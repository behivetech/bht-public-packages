import { posix } from "node:path";
import { gunzipSync } from "node:zlib";

/**
 * What a packed tarball says about itself. The staging run has checked the
 * bytes against the manifest's sha512, but the manifest comes from an earlier
 * job, so the `package.json` inside the file is read too: its name and
 * version must be the ones the manifest names, and its `publishConfig` may
 * hold only what a publish here uses (`access` public, and the pinned
 * registry). Anything else (`tag`, `directory`, `provenance`, ...) would
 * change where or how the version goes, and stops the run.
 */

const BLOCK = 512;
const NAME_AT = 0;
const NAME_LENGTH = 100;
const SIZE_AT = 124;
const SIZE_LENGTH = 12;
const TYPE_AT = 156;
const PREFIX_AT = 345;
const PREFIX_LENGTH = 155;
const OCTAL = 8;
const PACKAGE_JSON = "package/package.json";
/** The most one entry's content may be when it is read (a manifest is a few kilobytes), and the most a tarball may unpack to. */
const MAX_MANIFEST_BYTES = 1024 * 1024;
const MAX_UNPACKED_BYTES = 512 * 1024 * 1024;
const MAX_ENTRIES = 100_000;
const REGULAR_TYPES = new Set(["0", "\0"]);
const ALLOWED_PUBLISH_KEYS = new Set(["access", "registry"]);

/** A NUL-terminated field of a header as text. */
const fieldText = (header, at, length) =>
  header.toString("utf8", at, at + length).split("\0")[0];

/** The size field of a header; an unreadable one (not octal digits) throws. */
const sizeOf = (header) => {
  const text = fieldText(header, SIZE_AT, SIZE_LENGTH).trim();
  if (!/^[0-7]+$/.test(text)) throw new Error("unreadable entry size");
  return Number.parseInt(text, OCTAL);
};

/** The `path` a pax header record sets for the entry after it, or undefined. */
const paxPath = (content) =>
  /(?:^|\n)\d+ path=([^\n]*)\n/.exec(content.toString("utf8"))?.[1];

/**
 * The entries of an unpacked tar archive that are named `package/package.json`
 * (after normalizing the path), as `{ type, content }`.
 *
 * @param {Buffer} tar
 * @returns {{ type: string, content: Buffer }[]}
 */
const manifestEntries = (tar) => {
  const found = [];
  let offset = 0;
  let pendingPath;
  for (
    let seen = 0;
    offset + BLOCK <= tar.length && seen < MAX_ENTRIES;
    seen += 1
  ) {
    const header = tar.subarray(offset, offset + BLOCK);
    if (header.every((byte) => byte === 0)) break;
    const size = sizeOf(header);
    const type = String.fromCharCode(header[TYPE_AT]);
    const start = offset + BLOCK;
    if (start + size > tar.length) throw new Error("entry runs past the end");
    const prefix = fieldText(header, PREFIX_AT, PREFIX_LENGTH);
    const own = fieldText(header, NAME_AT, NAME_LENGTH);
    if (type === "x") pendingPath = paxPath(tar.subarray(start, start + size));
    else if (type === "L")
      pendingPath = fieldText(tar.subarray(start, start + size), 0, size);
    else if (type !== "g") {
      const path = pendingPath ?? (prefix === "" ? own : `${prefix}/${own}`);
      pendingPath = undefined;
      if (
        posix.normalize(path) === PACKAGE_JSON &&
        size <= MAX_MANIFEST_BYTES
      ) {
        found.push({ type, content: tar.subarray(start, start + size) });
      } else if (posix.normalize(path) === PACKAGE_JSON) {
        found.push({ type, content: null });
      }
    }
    offset = start + Math.ceil(size / BLOCK) * BLOCK;
  }
  return found;
};

/** The `package.json` inside a tarball, parsed; throws one line for the first thing wrong. */
const packedManifest = (label, bytes) => {
  let found;
  try {
    found = manifestEntries(
      gunzipSync(bytes, { maxOutputLength: MAX_UNPACKED_BYTES }),
    );
  } catch {
    throw new Error(
      `${label}: the tarball cannot be read as a package; nothing more was staged. Pack again.`,
    );
  }
  const [only] = found;
  if (
    found.length !== 1 ||
    !REGULAR_TYPES.has(only.type) ||
    only.content === null
  ) {
    throw new Error(
      `${label}: the tarball must hold exactly one regular package/package.json (it has ${found.length}); nothing more was staged. Pack again.`,
    );
  }
  try {
    return JSON.parse(only.content.toString("utf8"));
  } catch {
    throw new Error(
      `${label}: the package.json inside the tarball is not valid JSON; nothing more was staged. Pack again.`,
    );
  }
};

const trimSlashes = (url) => String(url).replace(/\/+$/, "");

/** The first `publishConfig` key that is not allowed, or undefined. */
const forbiddenKey = (config, registry) => {
  const isPlain =
    config !== null && typeof config === "object" && !Array.isArray(config);
  let bad;
  if (!isPlain) bad = "publishConfig";
  else {
    bad = Object.keys(config).find((key) => !ALLOWED_PUBLISH_KEYS.has(key));
    if (
      bad === undefined &&
      config.access !== undefined &&
      config.access !== "public"
    )
      bad = "access";
    if (
      bad === undefined &&
      config.registry !== undefined &&
      trimSlashes(config.registry) !== trimSlashes(registry)
    )
      bad = "registry";
  }
  return bad;
};

/**
 * Stops the run unless the package.json inside the tarball names the
 * manifest entry's package and version and carries only the `publishConfig`
 * a publish here uses.
 *
 * @param {object} ctx the run's context
 * @param {{ name: string, version: string }} entry the manifest entry
 * @param {Buffer} bytes the tarball, already checked against the manifest's integrity
 */
export const assertTarballManifest = (ctx, entry, bytes) => {
  const label = `${entry.name}@${entry.version}`;
  const inside = packedManifest(label, bytes);
  if (inside?.name !== entry.name || inside?.version !== entry.version) {
    throw new Error(
      `${label}: the package.json inside the tarball says ${String(inside?.name)}@${String(inside?.version)}; nothing more was staged. Pack again.`,
    );
  }
  if (inside.publishConfig !== undefined) {
    const key = forbiddenKey(inside.publishConfig, ctx.registry);
    if (key !== undefined) {
      throw new Error(
        `${label}: the package.json inside the tarball has a publishConfig \`${key}\` that a publish here does not use; nothing more was staged. Pack again.`,
      );
    }
  }
};
