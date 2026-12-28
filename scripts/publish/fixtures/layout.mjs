// A small stand-in for scripts/lib/layout.mjs, which a checkout may not have yet. The publish tests copy this
// into the temporary workspace they build, so they run with or without the real file and never depend on it.

export const PUBLISHED_ROOT = "packages";

export const LOCAL_ROOT = "packages-local";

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

export const PLAIN_PACKAGES = ["packages/utils/get-class-name"];

const segmentsOf = (path) => path.split(/[\\/]/).filter(Boolean);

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
