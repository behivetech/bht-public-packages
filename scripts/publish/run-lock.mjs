import {
  linkSync,
  mkdirSync,
  renameSync,
  rmSync,
  rmdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { STATE_FOLDER } from "./record-file.mjs";
import { inspectPath, readRegularFile } from "./safe-files.mjs";

/**
 * One run at a time. The whole run, a dry run included, holds an exclusive
 * lock in `.publish/`: a second run started while one waits out the 620 s gap
 * would otherwise rewrite package files, remove the first one's temporary
 * folder or publish beside it. The lock names the process that holds it, and
 * one whose process is gone (a run that was killed) is taken over.
 */

/** The lock file, from the repository root. */
export const LOCK_FILE = join(STATE_FOLDER, "lock");

const OWNER_ONLY_FILE = 0o600;
const OWNER_ONLY_FOLDER = 0o700;
const DECIMAL = 10;
/** `process.kill(pid, 0)` says "no such process" with this code; "not allowed" means it exists. */
const NO_SUCH_PROCESS = "ESRCH";

/**
 * Whether a process with this id is running.
 *
 * @param {number} pid
 * @returns {boolean}
 */
export const isRunning = (pid) => {
  let running = true;
  try {
    process.kill(pid, 0);
  } catch (error) {
    running = error.code !== NO_SUCH_PROCESS;
  }
  return running;
};

/** Creates the lock file holding this process's id; false when it exists already. */
const createLockFile = (file) => {
  let created = true;
  try {
    writeFileSync(file, `${process.pid}\n`, {
      flag: "wx",
      mode: OWNER_ONLY_FILE,
    });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    created = false;
  }
  return created;
};

/** The process id a lock file names, or undefined for a file that does not hold one. */
const holderOf = (root, file) => {
  const pid = Number.parseInt(readRegularFile(root, file) ?? "", DECIMAL);
  return Number.isInteger(pid) && pid > 0 ? pid : undefined;
};

/** Moves a lock file that names a dead process out of the way, in one atomic rename that only one of several runs can win; false when it was not the dead holder's. */
const clearStale = (root, file, dead) => {
  const aside = `${file}.stale-${process.pid}`;
  let cleared = false;
  try {
    renameSync(file, aside);
    if (holderOf(root, aside) === dead) {
      rmSync(aside, { force: true });
      cleared = true;
    } else {
      // A live run took the lock between the read and the rename: put it back.
      linkSync(aside, file);
      rmSync(aside, { force: true });
    }
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "EEXIST") throw error;
  }
  return cleared;
};

/** Takes the lock, replacing one whose process is gone; throws when a live process holds it. */
const takeLock = (root, file) => {
  let created = createLockFile(file);
  if (!created) {
    const holder = holderOf(root, file);
    if (holder === undefined || isRunning(holder)) {
      throw new Error(
        `Another publish run holds ${LOCK_FILE}${holder === undefined ? "" : ` (process ${holder})`}; wait for it to end, or delete the file if no run is going.`,
      );
    }
    created = clearStale(root, file, holder) && createLockFile(file);
  }
  if (!created) throw new Error(`${LOCK_FILE} could not be taken; try again.`);
};

/** Removes the lock when it is still this process's, and its folder when that is empty. */
const releaseLock = (root, file) => {
  if (holderOf(root, file) === process.pid) rmSync(file, { force: true });
  try {
    rmdirSync(dirname(file));
  } catch {
    // The folder holds other run files, or is gone: nothing to remove.
  }
};

/**
 * Takes the run's exclusive lock.
 *
 * @param {string} root repository root
 * @returns {() => void} releases the lock; safe to call more than once
 * @throws {Error} when a live run holds the lock, or `.publish/` is a link
 */
export const acquireLock = (root) => {
  const file = join(root, LOCK_FILE);
  inspectPath(root, file);
  mkdirSync(dirname(file), { recursive: true, mode: OWNER_ONLY_FOLDER });
  takeLock(root, file);
  return () => releaseLock(root, file);
};
