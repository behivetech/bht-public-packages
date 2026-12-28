import {
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";

/**
 * The run record of `pnpm publish:updated` on disk
 * (`.publish/publish-record.json`, gitignored): read and written without
 * ever going through a symbolic link, and written atomically.
 */

/** Throws when the path exists and is a symbolic link; a missing path is fine. */
const refuseSymlink = (path) => {
  let stats;
  try {
    stats = lstatSync(path);
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }
  if (stats.isSymbolicLink()) {
    throw new Error(`${path} is a symbolic link; refusing to use it.`);
  }
};

/**
 * Reads a JSON record file; undefined when it is missing or not JSON. Refuses
 * a symbolic link (the file or its folder).
 *
 * @param {string} file
 * @returns {unknown}
 */
export const readRecordFile = (file) => {
  refuseSymlink(dirname(file));
  refuseSymlink(file);
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
};

/**
 * Writes a JSON record atomically: a new temporary file in the same folder
 * (created exclusively, so it never follows a planted link), then a rename
 * over the target, which replaces the entry itself and never writes through
 * a link. Refuses a folder or target that is a symbolic link. The folder is
 * created owner-only when missing.
 *
 * @param {string} file
 * @param {unknown} data
 */
export const writeRecordFile = (file, data) => {
  const dir = dirname(file);
  refuseSymlink(dir);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  refuseSymlink(file);
  const temp = join(dir, `.${basename(file)}.${process.pid}.${Date.now()}.tmp`);
  writeFileSync(temp, `${JSON.stringify(data, null, 2)}\n`, {
    flag: "wx",
    mode: 0o600,
  });
  try {
    renameSync(temp, file);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
};
