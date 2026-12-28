import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import {
  COMPONENT_CATEGORIES,
  LOCAL_ROOT,
  PUBLISHED_ROOT,
  componentOf,
} from "../lib/layout.mjs";

/** The visible subdirectories of a directory; a missing directory has none. */
const visibleDirs = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
        .map((entry) => join(dir, entry.name))
        .sort()
    : [];

const isPackage = (dir) => existsSync(join(dir, "package.json"));

/**
 * The registry's scope, `registry.config.json#scope`: the npm scope of the
 * component packages and the first part of their address on the docs site. It
 * is not a folder.
 *
 * @param {string} root Absolute path of the repository root.
 * @returns {string}
 */
export const registryScope = (root) => {
  const { scope } = JSON.parse(
    readFileSync(join(root, "registry.config.json"), "utf8"),
  );

  if (typeof scope !== "string" || !scope)
    throw new Error('registry.config.json: "scope" is required.');

  return scope;
};

/**
 * Every registry package directory: `packages/<category>/<name>` that holds a
 * `package.json`, for the component categories (`COMPONENT_CATEGORIES` in
 * layout.mjs) and no other folder of `packages/`. Shared by the scripts that
 * check packages so they agree on what a component package is.
 *
 * @param {string} root Absolute path of the repository root.
 * @returns {string[]} Absolute package directories, by category then name.
 */
export const registryPackageDirs = (root) =>
  [...COMPONENT_CATEGORIES]
    .sort()
    .flatMap((category) => visibleDirs(join(root, PUBLISHED_ROOT, category)))
    .filter(
      (dir) =>
        isPackage(dir) &&
        componentOf(relative(root, dir).split(sep).join("/")) !== undefined,
    );

/**
 * Every workspace package that can be a style import target: the registry
 * packages, then the other packages under `packages/` (one level, or two for a
 * folder of packages such as `packages/blocks/core`), then the ones under
 * `packages-local/` (`packages-local/platform/ui`).
 *
 * @param {string} root Absolute path of the repository root.
 * @returns {string[]} Absolute package directories, each once.
 */
export const workspacePackageDirs = (root) => {
  const registry = registryPackageDirs(root);
  const listed = new Set(registry);
  const published = visibleDirs(join(root, PUBLISHED_ROOT));
  const local = visibleDirs(join(root, LOCAL_ROOT));

  return [
    ...registry,
    ...[
      ...published,
      ...published.flatMap(visibleDirs),
      ...local,
      ...local.flatMap(visibleDirs),
    ].filter((dir) => isPackage(dir) && !listed.has(dir)),
  ];
};

/**
 * A package's address on the docs site, `<scope>/<category>/<name>`: every
 * registry package has a page there, and no other package does.
 *
 * @param {string} root Absolute path of the repository root.
 * @param {string} dir Absolute package directory.
 * @returns {string | null} null for a package that is not a registry package.
 */
export const docsPathOf = (root, dir) => {
  const component = componentOf(relative(root, dir).split(sep).join("/"));

  return component
    ? `${registryScope(root)}/${component.category}/${component.name}`
    : null;
};
