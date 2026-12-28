/**
 * Where the packages live, kept here and not imported from a file the sync
 * writes into this repository: code the sync wrote must never run inside the
 * publish, where it could see the token.
 */

/** The folder whose packages go to the registry. */
export const PUBLISHED_ROOT = "packages";

/** The folder of packages that never go to the registry. */
export const LOCAL_ROOT = "packages-local";

/** The folders of `packages/` that hold component packages, one level down. */
export const COMPONENT_CATEGORIES = [
  "atoms",
  "molecules",
  "organisms",
  "templates",
  "forms",
  "hooks",
  "icons",
  "utils",
];

/** Packages inside a component category that are not components and have no docs page. */
const PLAIN_PACKAGES = ["packages/utils/get-class-name"];

const segmentsOf = (path) => path.split(/[\\/]/).filter(Boolean);

/**
 * The category and name of a component package folder, or undefined for any
 * other folder.
 *
 * @param {string} folder a path from the repository root
 * @returns {{ category: string, name: string } | undefined}
 */
export const componentOf = (folder) => {
  const [root, category, name, ...rest] = segmentsOf(folder);
  const found =
    root === PUBLISHED_ROOT &&
    COMPONENT_CATEGORIES.includes(category) &&
    name !== undefined &&
    rest.length === 0 &&
    !PLAIN_PACKAGES.includes(`${root}/${category}/${name}`);

  return found ? { category, name } : undefined;
};
