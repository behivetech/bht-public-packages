import { createHash } from "node:crypto";
import { constants, mkdirSync, readFileSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import {
  inspectPath,
  readRegularFile,
  writeRegularFile,
} from "./safe-files.mjs";

/**
 * The folder `--pack` fills and `--stage` reads: one tarball for each version
 * to send, and `manifest.json` that lists them in dependency order with the
 * commit they were built from and each tarball's integrity. The staging run
 * treats the folder and the manifest as untrusted input (they come from an
 * earlier job): every name, version, file name and digest is checked before a
 * tarball goes anywhere.
 */

/** The folder, from the repository root (inside the run's own, untracked folder). */
export const PACK_FOLDER = join(".publish", "pack");
const MANIFEST_FILE = "manifest.json";
/** A tarball's file name: one plain name, never a path. */
const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.tgz$/;
const SRI_PREFIX = "sha512-";
const READ_FLAGS = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0);
const SHORT_COMMIT = 12;

/** The integrity npm shows for a tarball: `sha512-` and the base64 of its SHA-512. */
export const integrityOf = (bytes) =>
  `${SRI_PREFIX}${createHash("sha512").update(bytes).digest("base64")}`;

/** The SHA-1 npm calls a shasum, in hex. */
export const shasumOf = (bytes) =>
  createHash("sha1").update(bytes).digest("hex");

/** The tarball's file name for a package version: `@scope/name` at `1.2.0` is `scope-name-1.2.0.tgz`. */
export const tarballName = (name, version) =>
  `${`${name.replace(/^@/, "")}-${version}`.replace(/[^A-Za-z0-9._-]/g, "-")}.tgz`;

/** The absolute path of a file in the pack folder. */
export const packPath = (ctx, file) => join(ctx.root, PACK_FOLDER, file);

/** Empties the pack folder (making it when it is missing); a link on its path stops the run. */
export const resetPackFolder = (ctx) => {
  const folder = join(ctx.root, PACK_FOLDER);
  inspectPath(ctx.root, folder);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
};

/** Writes `manifest.json`: the commit, and each version's name, version, file and integrity, in the order given. */
export const writeManifest = (ctx, head, entries) =>
  writeRegularFile(
    ctx.root,
    packPath(ctx, MANIFEST_FILE),
    `${JSON.stringify({ commit: head, packages: entries }, null, 2)}\n`,
  );

/** One manifest entry, checked against the workspace; throws one line for the first thing wrong. */
const checkedEntry = (ctx, entry) => {
  const known =
    typeof entry?.name === "string" && ctx.names.includes(entry.name);
  if (!known) {
    throw new Error(
      "The pack manifest names a package that is not a public workspace package; nothing was staged. Pack again.",
    );
  }
  if (entry.version !== ctx.versionOf(entry.name)) {
    throw new Error(
      `The pack manifest has ${entry.name}@${entry.version}, but the workspace has ${ctx.label(entry.name)}; nothing was staged. Pack again.`,
    );
  }
  const plain =
    typeof entry.file === "string" &&
    FILE_NAME.test(entry.file) &&
    basename(entry.file) === entry.file;
  if (
    !plain ||
    typeof entry.integrity !== "string" ||
    !entry.integrity.startsWith(SRI_PREFIX)
  ) {
    throw new Error(
      `The pack manifest entry for ${ctx.label(entry.name)} has a file name or an integrity that is not valid; nothing was staged. Pack again.`,
    );
  }
  return {
    name: entry.name,
    version: entry.version,
    file: entry.file,
    integrity: entry.integrity,
  };
};

/**
 * Reads and checks the manifest of the pack folder.
 *
 * @param {object} ctx the run's context
 * @param {string} head the commit this checkout is on
 * @returns {Map<string, { name: string, version: string, file: string, integrity: string }>} the entries by package name
 */
export const readManifest = (ctx, head) => {
  const text = readRegularFile(ctx.root, packPath(ctx, MANIFEST_FILE));
  if (text === undefined) {
    throw new Error(
      `${PACK_FOLDER}/${MANIFEST_FILE} is missing; run the pack step first.`,
    );
  }
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(
      `${PACK_FOLDER}/${MANIFEST_FILE} is not valid JSON; nothing was staged. Pack again.`,
    );
  }
  if (json?.commit !== head) {
    throw new Error(
      `The versions were packed from ${String(json?.commit).slice(0, SHORT_COMMIT)}, but this checkout is at ${head.slice(0, SHORT_COMMIT)}; nothing was staged. Pack again.`,
    );
  }
  if (!Array.isArray(json.packages)) {
    throw new Error(
      `${PACK_FOLDER}/${MANIFEST_FILE} lists no packages array; nothing was staged. Pack again.`,
    );
  }
  const entries = json.packages.map((entry) => checkedEntry(ctx, entry));
  if (new Set(entries.map((entry) => entry.name)).size !== entries.length) {
    throw new Error(
      "The pack manifest names a package twice; nothing was staged. Pack again.",
    );
  }
  return new Map(entries.map((entry) => [entry.name, entry]));
};

/** The bytes of a tarball of the pack folder; a missing file, a link or a file that is not regular stops the run. */
export const readTarball = (ctx, entry) => {
  const path = packPath(ctx, entry.file);
  if (inspectPath(ctx.root, path) !== "file") {
    throw new Error(
      `${PACK_FOLDER}/${entry.file} is missing or not a regular file; nothing more was staged. Pack again.`,
    );
  }
  return readFileSync(path, { flag: READ_FLAGS });
};

/** Reads a tarball and stops unless its integrity is the manifest's. */
export const verifiedTarball = (ctx, entry) => {
  const bytes = readTarball(ctx, entry);
  if (integrityOf(bytes) !== entry.integrity) {
    throw new Error(
      `${PACK_FOLDER}/${entry.file} does not match the integrity in the manifest; nothing more was staged. Pack again.`,
    );
  }
  return bytes;
};
