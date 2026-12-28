import { posix, sep } from "node:path";
import { PUBLISHED_ROOT } from "./published-layout.mjs";

/**
 * The publish scope: only the packages under `packages/` ever go to a
 * registry. `isPublishedFolder` is the one place that says so, and the run
 * (`workspace-packages.mjs`) leaves every other package out of what it
 * publishes.
 */

/**
 * Whether a folder from the repository root is inside `packages/`.
 *
 * @param {string} folder a path from the repository root
 * @returns {boolean}
 */
export const isPublishedFolder = (folder) => {
  const [first, ...rest] = posix
    .normalize(folder.split(sep).join("/"))
    .split("/");

  return first === PUBLISHED_ROOT && rest.length > 0 && !rest.includes("..");
};
