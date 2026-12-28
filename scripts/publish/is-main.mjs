import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Whether a module is the script `node` was started on, compared by real
 * path: a checkout reached through a symbolic link folder is still the same
 * file, and a plain comparison of the two paths would say it is not.
 *
 * @param {string} moduleUrl the module's `import.meta.url`
 * @returns {boolean}
 */
export const isMain = (moduleUrl) =>
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(moduleUrl));
