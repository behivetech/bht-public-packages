import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Temporary folders for the publish tests, removed when the test process ends. */

const cleanups = [];
process.on("exit", () => {
  cleanups.forEach((path) => rmSync(path, { recursive: true, force: true }));
});

/**
 * A temporary folder that is removed when the test process ends.
 *
 * @param {string} prefix
 * @returns {string}
 */
export const tempDir = (prefix) => {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  cleanups.push(dir);
  return dir;
};
