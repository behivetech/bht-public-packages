import { gunzipSync } from "node:zlib";

/**
 * What a packed tarball says about itself. The staging run has checked the
 * bytes against the manifest's sha512, but the manifest comes from an earlier
 * job, so the `package.json` inside the file is read too: its name and
 * version must be the ones the manifest names, and its `publishConfig` may
 * hold only what a publish here uses (`access` public, and the pinned
 * registry). Anything else (`tag`, `directory`, `provenance`, ...) would
 * change where or how the version goes, and stops the run.
 *
 * The reader accepts one plain shape only, the one `pnpm pack` writes: ustar
 * headers with a valid checksum, regular files (`0`) and directories (`5`),
 * every path under `package/` (a long path uses the ustar `prefix` field),
 * and, after the first all-zero block, nothing but zero bytes. Anything that
 * another reader (npm unpacking with the first folder stripped, node-tar)
 * could read differently, such as pax or GNU headers, a second top folder, a
 * second archive or entries after the end, is refused, so what is checked is
 * what is staged.
 */

const BLOCK = 512;
const NAME_AT = 0;
const NAME_LENGTH = 100;
const SIZE_AT = 124;
const SIZE_LENGTH = 12;
const CHECKSUM_AT = 148;
const CHECKSUM_LENGTH = 8;
const TYPE_AT = 156;
const MAGIC_AT = 257;
const MAGIC = "ustar\0";
const PREFIX_AT = 345;
const PREFIX_LENGTH = 155;
const OCTAL = 8;
const ROOT = "package";
const PACKAGE_JSON = `${ROOT}/package.json`;
/** The most a `package.json` may be when it is read (a manifest is a few kilobytes), and the most a tarball may unpack to. */
const MAX_MANIFEST_BYTES = 1024 * 1024;
const MAX_UNPACKED_BYTES = 512 * 1024 * 1024;
const MAX_ENTRIES = 100_000;
const FILE_TYPE = "0";
const DIRECTORY_TYPE = "5";
const ALLOWED_PUBLISH_KEYS = new Set(["access", "registry"]);

/** A NUL-terminated field of a header as text; bytes after the NUL must be NUL too. */
const fieldText = (header, at, length) => {
  const bytes = header.subarray(at, at + length);
  const end = bytes.indexOf(0);
  if (end !== -1 && bytes.subarray(end).some((byte) => byte !== 0)) {
    throw new Error("a name field with bytes after its end");
  }
  return bytes.toString("utf8", 0, end === -1 ? length : end);
};

/** An octal number field; anything but octal digits throws. */
const octalOf = (header, at, length) => {
  const text = fieldText(header, at, length).trim();
  if (!/^[0-7]+$/.test(text)) throw new Error("unreadable number");
  return Number.parseInt(text, OCTAL);
};

/** Throws unless the header's checksum field is the sum of its bytes (the field itself counted as spaces). */
const assertChecksum = (header) => {
  let sum = 0;
  header.forEach((byte, index) => {
    const inField =
      index >= CHECKSUM_AT && index < CHECKSUM_AT + CHECKSUM_LENGTH;
    sum += inField ? 0x20 : byte;
  });
  // The field is six octal digits, a NUL and a space.
  const written = header
    .toString("utf8", CHECKSUM_AT, CHECKSUM_AT + CHECKSUM_LENGTH)
    .replace(/[\0 ]+$/, "");
  if (!/^[0-7]+$/.test(written) || Number.parseInt(written, OCTAL) !== sum) {
    throw new Error("bad header checksum");
  }
};

/** The entry's path (the ustar prefix and name), checked to sit plainly under `package/`. */
const pathOf = (header, type) => {
  const own = fieldText(header, NAME_AT, NAME_LENGTH);
  const prefix = fieldText(header, PREFIX_AT, PREFIX_LENGTH);
  const full = prefix === "" ? own : `${prefix}/${own}`;
  const trimmed =
    type === DIRECTORY_TYPE && full.endsWith("/") ? full.slice(0, -1) : full;
  const parts = trimmed.split("/");
  const plain =
    !trimmed.includes("\\") &&
    parts[0] === ROOT &&
    parts.every((part) => part !== "" && part !== "." && part !== "..") &&
    (parts.length > 1 || type === DIRECTORY_TYPE);
  if (!plain) throw new Error("a path that is not plainly under package/");
  return trimmed;
};

/**
 * Walks the archive and returns its entries named `package/package.json`, as
 * `{ type, content }`. Throws for anything outside the plain shape.
 *
 * @param {Buffer} tar
 * @returns {{ type: string, content: Buffer | null }[]}
 */
const manifestEntries = (tar) => {
  const found = [];
  let offset = 0;
  for (let seen = 0; ; seen += 1) {
    if (offset + BLOCK > tar.length) throw new Error("no end of archive");
    const header = tar.subarray(offset, offset + BLOCK);
    if (header.every((byte) => byte === 0)) break;
    if (seen >= MAX_ENTRIES) throw new Error("too many entries");
    assertChecksum(header);
    if (fieldText(header, MAGIC_AT, MAGIC.length) !== "ustar") {
      throw new Error("not a ustar header");
    }
    const type = String.fromCharCode(header[TYPE_AT]);
    if (type !== FILE_TYPE && type !== DIRECTORY_TYPE) {
      throw new Error("an entry type that is not a file or a directory");
    }
    const path = pathOf(header, type);
    const size = octalOf(header, SIZE_AT, SIZE_LENGTH);
    const start = offset + BLOCK;
    if (type === DIRECTORY_TYPE && size !== 0) {
      throw new Error("a directory with content");
    }
    if (path !== PACKAGE_JSON && path.toLowerCase() === PACKAGE_JSON) {
      throw new Error("a second package.json in other letter case");
    }
    if (start + size > tar.length) throw new Error("entry runs past the end");
    if (path === PACKAGE_JSON) {
      found.push({
        type,
        content:
          size <= MAX_MANIFEST_BYTES ? tar.subarray(start, start + size) : null,
      });
    }
    offset = start + Math.ceil(size / BLOCK) * BLOCK;
  }
  if (tar.subarray(offset).some((byte) => byte !== 0)) {
    throw new Error("data after the end of the archive");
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
  } catch (error) {
    throw new Error(
      `${label}: the tarball is not the plain shape \`pnpm pack\` writes (${error.message}); nothing more was staged. Pack again.`,
    );
  }
  const [only] = found;
  if (found.length !== 1 || only.type !== FILE_TYPE || only.content === null) {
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
