import {
  lstatSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * The temporary files of one publish run: an empty npm config that installs
 * and builds read instead of the maintainer's own (so no token reaches a
 * package script), and the npmrc that holds the token for the moment of one
 * `pnpm publish` and no longer. Everything lives in one folder whose name
 * starts with `SESSION_PREFIX`.
 */

/** The fixed start of the folder name; each run removes folders a killed run left behind. */
export const SESSION_PREFIX = "bht-publish-";

const SIGNALS = { SIGHUP: 1, SIGINT: 2, SIGTERM: 15 };

/**
 * Removes the session folders an earlier run that was killed left in `tmp`.
 * Only real folders with the fixed prefix are removed, never a link.
 *
 * @param {string} [tmp]
 * @returns {number} how many were removed
 */
export const removeStaleSessions = (tmp = tmpdir()) => {
  const stale = readdirSync(tmp).filter((name) => {
    const path = join(tmp, name);
    return name.startsWith(SESSION_PREFIX) && lstatSync(path).isDirectory();
  });
  stale.forEach((name) =>
    rmSync(join(tmp, name), { recursive: true, force: true }),
  );
  return stale.length;
};

/**
 * Runs `work` inside a session. On every way out (return, throw, SIGINT,
 * SIGTERM, SIGHUP) the folder is removed and `onClose` runs once.
 *
 * Child processes run synchronously, so a signal sent to this process alone
 * is handled when the running child ends: a SIGTERM during `pnpm publish`
 * waits for that publish to finish (Ctrl-C in a terminal reaches the child
 * too, and ends it).
 *
 * @template T
 * @param {{ tmp?: string, onClose?: () => void }} options
 * @param {(session: { emptyConfig: string, tokenConfig: string }) => Promise<T>} work
 * @returns {Promise<T>}
 */
export const withSession = async ({ tmp = tmpdir(), onClose }, work) => {
  const dir = mkdtempSync(join(tmp, SESSION_PREFIX));
  const emptyConfig = join(dir, "empty.npmrc");
  const tokenConfig = join(dir, "publish.npmrc");
  writeFileSync(emptyConfig, "", { mode: 0o600 });
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try {
      rmSync(dir, { recursive: true, force: true });
    } finally {
      onClose?.();
    }
  };
  const handlers = Object.entries(SIGNALS).map(([signal, code]) => {
    const handler = () => {
      try {
        close();
      } finally {
        process.exit(128 + code);
      }
    };
    process.on(signal, handler);
    return [signal, handler];
  });
  try {
    return await work({ emptyConfig, tokenConfig });
  } finally {
    handlers.forEach(([signal, handler]) => process.off(signal, handler));
    close();
  }
};

/**
 * Writes the token's npmrc, runs `publish`, and removes the file again,
 * whatever `publish` does.
 *
 * @template T
 * @param {{ file: string, host: string, token: string }} config
 * @param {() => T} publish
 * @returns {T}
 */
export const withTokenFile = ({ file, host, token }, publish) => {
  writeFileSync(file, `//${host}/:_authToken=${token}\n`, { mode: 0o600 });
  try {
    return publish();
  } finally {
    rmSync(file, { force: true });
  }
};
