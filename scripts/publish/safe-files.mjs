import { constants, lstatSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";

/**
 * The one way this tool opens or writes a file inside the checkout. A package
 * folder is part of the repository, so anyone who can commit there can plant
 * a symbolic link in it (CWE-59): read through one, the tool would publish an
 * outside file's text; written through one, it would overwrite it. Every
 * path is walked from the repository root, one segment at a time, and a link
 * anywhere on it is refused. Only regular files are read or written, and the
 * last step never follows a link even if one appears after the check.
 */

/** Opens a path's last step without following a link, where the platform can say so. */
const NO_FOLLOW = constants.O_NOFOLLOW ?? 0;
const READ_FLAGS = constants.O_RDONLY | NO_FOLLOW;
const WRITE_FLAGS =
  constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | NO_FOLLOW;
const ABSENT_CODES = new Set(["ENOENT", "ENOTDIR"]);

/** The name of what a `Stats` describes. */
const kindOfStats = (stats) =>
  [
    ["link", stats.isSymbolicLink()],
    ["file", stats.isFile()],
    ["directory", stats.isDirectory()],
  ].find(([, matches]) => matches)?.[0] ?? "other";

/**
 * What a path is, without following a link: "missing", "link", "file",
 * "directory" or "other".
 *
 * @param {string} path
 * @returns {"missing" | "link" | "file" | "directory" | "other"}
 */
export const entryKind = (path) => {
  let kind = "missing";
  try {
    kind = kindOfStats(lstatSync(path));
  } catch (error) {
    if (!ABSENT_CODES.has(error.code)) throw error;
  }
  return kind;
};

/** The path's steps below `root`; throws for a path outside it. */
const stepsBelow = (root, path) => {
  const from = relative(root, path);
  if (from === ".." || from.startsWith(`..${sep}`) || isAbsolute(from)) {
    throw new Error(`${path} is outside the repository; refusing to use it.`);
  }
  return from.split(sep).filter(Boolean);
};

/** A path as shown in a message: from the root. */
const shown = (root, path) => relative(root, path) || ".";

/**
 * What a path inside the checkout is. Every step from `root` down is looked
 * at without following links, and a link on any of them throws. The root
 * itself is not looked at: where the checkout sits is the maintainer's own
 * business.
 *
 * @param {string} root the repository root
 * @param {string} path
 * @returns {"missing" | "file" | "directory" | "other"} what the last step is
 */
export const inspectPath = (root, path) => {
  let current = root;
  let kind = "directory";
  for (const step of stepsBelow(root, path)) {
    current = join(current, step);
    kind = entryKind(current);
    if (kind === "link") {
      throw new Error(
        `${shown(root, current)} is a symbolic link; refusing to use it.`,
      );
    }
    if (kind === "missing") break;
  }
  return kind;
};

/** Throws unless the path is a regular file or missing. */
const assertRegularOrMissing = (root, path) => {
  const kind = inspectPath(root, path);
  if (kind !== "file" && kind !== "missing") {
    throw new Error(
      `${shown(root, path)} is not a regular file; refusing to use it.`,
    );
  }
  return kind;
};

/**
 * Reads a regular file inside the checkout as text; undefined when it is
 * missing. Throws for a link on its path and for anything that is not a
 * regular file.
 *
 * @param {string} root the repository root
 * @param {string} path
 * @returns {string | undefined}
 */
export const readRegularFile = (root, path) =>
  assertRegularOrMissing(root, path) === "file"
    ? readFileSync(path, { encoding: "utf8", flag: READ_FLAGS })
    : undefined;

/**
 * Reads a regular file inside the checkout as text; throws when it is missing
 * as well.
 *
 * @param {string} root the repository root
 * @param {string} path
 * @returns {string}
 */
export const requireRegularFile = (root, path) => {
  const text = readRegularFile(root, path);
  if (text === undefined) throw new Error(`${shown(root, path)} is missing.`);
  return text;
};

/**
 * Reads and parses a JSON file inside the checkout, as `requireRegularFile`.
 *
 * @param {string} root the repository root
 * @param {string} path
 * @returns {any}
 */
export const readJsonFile = (root, path) =>
  JSON.parse(requireRegularFile(root, path));

/**
 * Writes text to a regular file inside the checkout (creating it when it is
 * missing). Throws for a link on its path and for anything that is not a
 * regular file.
 *
 * @param {string} root the repository root
 * @param {string} path
 * @param {string} text
 */
export const writeRegularFile = (root, path, text) => {
  assertRegularOrMissing(root, path);
  writeFileSync(path, text, { flag: WRITE_FLAGS });
};
