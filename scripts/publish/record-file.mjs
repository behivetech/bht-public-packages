import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { inspectPath } from "./safe-files.mjs";

/**
 * The files `pnpm publish:updated` keeps in `.publish/` (gitignored): read and
 * written without ever going through a symbolic link, and written atomically.
 * A file in that folder that git tracks is refused: it came from a commit, not
 * from a run.
 */

/** Where the run's own files live, from the repository root. */
export const STATE_FOLDER = ".publish";
const OWNER_ONLY_FILE = 0o600;
const OWNER_ONLY_FOLDER = 0o700;

/** Stops when the file or the folder above it is a link; the folder above is the one under the root. */
const refuseLinks = (file) => inspectPath(dirname(dirname(file)), file);

/**
 * Reads a JSON record file; undefined when it is missing or not JSON. Refuses
 * a symbolic link (the file or its folder).
 *
 * @param {string} file
 * @returns {unknown}
 */
export const readRecordFile = (file) => {
  refuseLinks(file);
  let record;
  try {
    record = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    record = undefined;
  }
  return record;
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
  refuseLinks(file);
  mkdirSync(dir, { recursive: true, mode: OWNER_ONLY_FOLDER });
  const temp = join(dir, `.${basename(file)}.${process.pid}.${Date.now()}.tmp`);
  writeFileSync(temp, `${JSON.stringify(data, null, 2)}\n`, {
    flag: "wx",
    mode: OWNER_ONLY_FILE,
  });
  try {
    renameSync(temp, file);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
};

/**
 * Stops when git tracks anything in `.publish/`. A committed state file would
 * make every run stop and ask for a restore that writes where the commit says.
 * Fails closed: when git cannot answer, the run stops too.
 *
 * @param {string} root the repository root
 */
export const assertStateUntracked = (root) => {
  const tracked = execFileSync("git", ["ls-files", "--", `:(icase)${STATE_FOLDER}`], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  if (tracked !== "") {
    throw new Error(
      `git tracks ${tracked.split("\n")[0]}; ${STATE_FOLDER}/ must hold only what a run writes (git rm --cached it).`,
    );
  }
};
