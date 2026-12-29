import {
  lstatSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { isRunning } from "./run-lock.mjs";

/**
 * The temporary files of one publish run: an empty npm config that installs
 * and builds read instead of the maintainer's own (so no token reaches a
 * package script), and, apart from it, the npmrc that holds the token for the
 * moment of one `pnpm publish` and no longer. The token's folder is made when
 * a publish starts, so a script that ran earlier cannot know its path. Every
 * folder's name starts with `SESSION_PREFIX` and the id of this process.
 */

/** The fixed start of every folder name; each run removes the folders of runs that are gone. */
export const SESSION_PREFIX = "bht-publish-";

/** The signals that end a run, with their numbers: the exit code is 128 plus the number. */
const SIGNALS = { SIGHUP: 1, SIGINT: 2, SIGTERM: 15 };
const EXIT_CODE_SIGNAL_BASE = 128;
const OWNER_ONLY_FILE = 0o600;
const DECIMAL = 10;

/**
 * The environment for a child, with npm's user config pointed at one file.
 * That file hides the maintainer's own `~/.npmrc` from npm and pnpm; it does
 * not hide pnpm's own global auth file, and a script can still read files by
 * path (README.md, "The token").
 *
 * @param {string} file the npmrc the child is to read
 * @returns {Record<string, string | undefined>}
 */
export const configEnv = (file) => {
  const inherited = { ...process.env };
  Object.keys(inherited)
    .filter((key) => key.toLowerCase() === "npm_config_userconfig")
    .forEach((key) => delete inherited[key]);
  return { ...inherited, npm_config_userconfig: file };
};

/** The folder name's start for this process: the prefix and its id. */
const ownPrefix = () => `${SESSION_PREFIX}${process.pid}-`;

/** The process id a session folder's name carries, or undefined for a name that has none. */
const ownerOf = (name) => {
  const match = new RegExp(`^${SESSION_PREFIX}(\\d+)-`).exec(name);
  return match === null ? undefined : Number.parseInt(match[1], DECIMAL);
};

/**
 * Removes the session folders that runs which are gone left in `tmp`: a
 * folder counts only when the process id in its name is not running, so a
 * second clone's live run keeps its folder and its token file. Only real
 * folders are removed, never a link.
 *
 * @param {string} [tmp]
 * @returns {number} how many were removed
 */
export const removeStaleSessions = (tmp = tmpdir()) => {
  const stale = readdirSync(tmp).filter((name) => {
    const owner = ownerOf(name);
    return (
      owner !== undefined &&
      !isRunning(owner) &&
      lstatSync(join(tmp, name)).isDirectory()
    );
  });
  stale.forEach((name) =>
    rmSync(join(tmp, name), { recursive: true, force: true }),
  );
  return stale.length;
};

/**
 * Runs `work` inside a session. On every way out (return, throw, SIGINT,
 * SIGTERM, SIGHUP) the folder is removed and `onClose` runs once, told
 * whether a signal ended the run (`"signal"`) or the work did (`"exit"`).
 *
 * Child processes run synchronously, so a signal sent to this process alone
 * is handled when the running child ends: a SIGTERM during `pnpm publish`
 * waits for that publish to finish (Ctrl-C in a terminal reaches the child
 * too, and ends it).
 *
 * @template T
 * @param {{ tmp?: string, onClose?: (reason: "exit" | "signal") => void }} options
 * @param {(session: { emptyConfig: string, tmp: string }) => Promise<T>} work
 * @returns {Promise<T>}
 */
export const withSession = async ({ tmp = tmpdir(), onClose }, work) => {
  const dir = mkdtempSync(join(tmp, ownPrefix()));
  const emptyConfig = join(dir, "empty.npmrc");
  writeFileSync(emptyConfig, "", { mode: OWNER_ONLY_FILE });
  let closed = false;
  const close = (reason) => {
    if (!closed) {
      closed = true;
      try {
        rmSync(dir, { recursive: true, force: true });
      } finally {
        onClose?.(reason);
      }
    }
  };
  const handlers = Object.entries(SIGNALS).map(([signal, code]) => {
    const handler = () => {
      try {
        close("signal");
      } finally {
        process.exit(EXIT_CODE_SIGNAL_BASE + code);
      }
    };
    process.on(signal, handler);
    return [signal, handler];
  });
  try {
    return await work({ emptyConfig, tmp });
  } finally {
    handlers.forEach(([signal, handler]) => process.off(signal, handler));
    close("exit");
  }
};

/**
 * Writes the bytes of a tarball (already checked) to a file of its own, in a
 * folder made just for this call (mode 0600), runs `use` with the file's path
 * and removes the folder again, whatever `use` does. What is sent is then
 * exactly the bytes that were checked, never a file that could change in
 * between. `use` is synchronous, so a signal is handled only after the folder
 * is gone.
 *
 * @template T
 * @param {{ tmp: string, name: string, bytes: Buffer }} config `name` is a plain file name
 * @param {(file: string) => T} use
 * @returns {T}
 */
export const withStagedFile = ({ tmp, name, bytes }, use) => {
  const dir = mkdtempSync(join(tmp, `${ownPrefix()}tarball-`));
  try {
    const file = join(dir, name);
    writeFileSync(file, bytes, { mode: OWNER_ONLY_FILE });
    return use(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

/**
 * Makes a folder of its own, writes the token's npmrc into it, runs
 * `publish` with that file's path, and removes the folder again, whatever
 * `publish` does. `publish` is synchronous, so a signal is handled only after
 * the folder is gone.
 *
 * @template T
 * @param {{ tmp: string, host: string, token: string }} config
 * @param {(file: string) => T} publish
 * @returns {T}
 */
export const withTokenFile = ({ tmp, host, token }, publish) => {
  const dir = mkdtempSync(join(tmp, `${ownPrefix()}token-`));
  const file = join(dir, "publish.npmrc");
  try {
    writeFileSync(file, `//${host}/:_authToken=${token}\n`, {
      mode: OWNER_ONLY_FILE,
    });
    return publish(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
