// Types of layout.mjs, for the TypeScript that imports it (the block builder, the docs scripts, the generators).

/** The repository the published packages link to: the `repository.url` of every package under `packages/`. */
export declare const PUBLIC_REPOSITORY_URL: string;

/** The same repository over SSH, for a push with a deploy key. */
export declare const PUBLIC_REPOSITORY_SSH_URL: string;

/** The folder of the packages that are published to npm. */
export declare const PUBLISHED_ROOT: string;

/** The folder of the packages that are never published. */
export declare const LOCAL_ROOT: string;

/** Every folder that holds workspace code. */
export declare const WORKSPACE_ROOTS: string[];

/** The component categories, in the order the docs site shows them: `packages/<category>/<name>`. */
export declare const COMPONENT_CATEGORIES: string[];

/** Folders of a component category that hold a plain package, not a component. */
export declare const PLAIN_PACKAGES: string[];

/** The scope's manifest, from the repository root: `packages/scope.json`. */
export declare const SCOPE_MANIFEST: string;

/** The folder of a component package, from the repository root. */
export declare const componentFolder: (
  category: string,
  name: string,
) => string;

/** The category and name of a component package folder (`packages/atoms/button`), or `undefined`. */
export declare const componentOf: (
  folder: string,
) => { category: string; name: string } | undefined;

/** Whether a path from the repository root is a component package's folder or a file in one. */
export declare const isComponentPath: (path: string) => boolean;

/** Where a package folder was before the folders moved, so a release tag made before the move can be read. */
export declare const formerFolders: (folder: string, scope: string) => string[];
