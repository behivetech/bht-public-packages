// Where things live in this repository, for every tool that walks it. Data and path arithmetic only (no file
// system), so the block builder, the docs scripts and the generators import it as it is; layout.d.mts types it.
//
//   packages/        published to npm, nothing else (`packages/env` is private for now)
//   packages-local/  never published: the platform's source-only packages and the repository's own tooling
//   apps/            the apps
//
// One package, one folder (`packages/styles`). Several packages of one kind get a parent folder named after
// itself (`packages/atoms/button`, `packages/blocks/core`). README.md, "Structure", is the map.

/**
 * The repository the published packages link to: the `repository.url` of every package under `packages/`.
 * The component, hook, util and icon generators write it, and the repository's tests check every manifest
 * against it.
 */
export const PUBLIC_REPOSITORY_URL =
  "https://github.com/behivetech/bht-public-packages.git";

/** The same repository over SSH, for a push with a deploy key. A test holds that it names the same repository as `PUBLIC_REPOSITORY_URL`. */
export const PUBLIC_REPOSITORY_SSH_URL =
  "git@github.com:behivetech/bht-public-packages.git";

/** The folder of the packages that are published to npm. */
export const PUBLISHED_ROOT = "packages";

/** The folder of the packages that are never published. */
export const LOCAL_ROOT = "packages-local";

/** Every folder that holds workspace code: where the block builder and `pnpm check:blocks` look. */
export const WORKSPACE_ROOTS = [PUBLISHED_ROOT, LOCAL_ROOT, "apps"];

/**
 * The component categories, in the order the docs site shows them. `packages/<category>/<name>` is the
 * component package `@<scope>/<category>.<name>`: it has a page on the docs site at
 * `/<scope>/<category>/<name>`, a docs snapshot per released version in
 * `docs-history/<scope>/<category>/<name>/<version>/`, and its blocks are written in the `bht` cascade layer.
 * Every other folder of `packages/` holds plain packages. The scope is `registry.config.json#scope`, not a
 * folder.
 */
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

/**
 * Folders of a component category that hold a plain package, not a component: it is published under its own
 * name (`@behivetech/get-class-name`), not as `@<scope>/<category>.<name>`, and has no page on the docs site.
 */
export const PLAIN_PACKAGES = ["packages/utils/get-class-name"];

/** The scope's manifest (name, tagline, class prefix, tokens): one file, because there is one scope. */
export const SCOPE_MANIFEST = `${PUBLISHED_ROOT}/scope.json`;

/** A path's segments, whichever separator it was written with. */
const segmentsOf = (path) => path.split(/[\\/]/).filter(Boolean);

/** The folder of a component package, from the repository root. */
export const componentFolder = (category, name) =>
  `${PUBLISHED_ROOT}/${category}/${name}`;

/**
 * The category and name of a component package folder.
 *
 * @param {string} folder A folder from the repository root (`packages/atoms/button`).
 * @returns {{ category: string, name: string } | undefined} `undefined` for any other folder.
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

/**
 * Whether a path from the repository root is a component package's folder or a file in one
 * (`packages/atoms/button/button.block.ts`).
 *
 * @param {string} path A path from the repository root, with either separator.
 */
export const isComponentPath = (path) => {
  const [root, category, name] = segmentsOf(path);

  return (
    root === PUBLISHED_ROOT &&
    COMPONENT_CATEGORIES.includes(category) &&
    name !== undefined &&
    !PLAIN_PACKAGES.includes(`${root}/${category}/${name}`)
  );
};

/**
 * Where a component package was before the folders moved (November 2026), so a release tag made before the
 * move can still be read (`git show <tag>:<folder>/package.json`). Empty for any other folder: only the release
 * history of the component packages is checked (`scripts/check-publish-config.mjs`).
 *
 * @param {string} folder A folder from the repository root.
 * @param {string} scope `registry.config.json#scope`: a component was at `registry/<scope>/<category>/<name>`.
 * @returns {string[]} The earlier folders, from the repository root.
 */
export const formerFolders = (folder, scope) => {
  const component = componentOf(folder);

  return component
    ? [`registry/${scope}/${component.category}/${component.name}`]
    : [];
};
