import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CONVERT_PACKAGE_NAMES } from "../constants.js";
import {
  isWorkspaceMember,
  nameOf,
  versionOf,
  workspacePackageFolder,
  workspaceRootOf,
} from "../workspace-root.js";

/** The range of a package a pnpm workspace holds: the workspace's own copy, which only that workspace can install. */
const WORKSPACE_RANGE = "workspace:*";

/** The lockfile each package manager writes, and the command that installs from the manifest. */
const INSTALLERS: ReadonlyArray<readonly [lockfile: string, command: string]> =
  [
    ["pnpm-lock.yaml", "pnpm install"],
    ["yarn.lock", "yarn install"],
    ["bun.lock", "bun install"],
    ["bun.lockb", "bun install"],
    ["package-lock.json", "npm install"],
  ];

/** `start` and every folder above it, nearest first. */
const foldersUp = (start: string): string[] => {
  const folders = [start];
  let above = dirname(start);

  while (above !== folders.at(-1)) {
    folders.push(above);
    above = dirname(above);
  }

  return folders;
};

/**
 * The root of the workspace that holds the package in `folder`: the nearest workspace above it, and only when the
 * workspace's globs name the package's own folder (a project below a workspace root that does not list it cannot
 * install a `workspace:*` range, and is no place to link a copy into).
 */
const workspaceHolding = (folder: string): string | undefined => {
  const root = workspaceRootOf(join(folder, "package.json"));

  return root && isWorkspaceMember(root, folder) ? root : undefined;
};

/**
 * The version of `name` installed for the package in `folder`: the `node_modules/<name>` of the folder or the
 * nearest one above it that has the package, as Node resolves it.
 */
const installedVersion = (folder: string, name: string): string | undefined => {
  const at = foldersUp(folder).find((dir) =>
    existsSync(join(dir, "node_modules", name, "package.json")),
  );

  return at ? versionOf(join(at, "node_modules", name)) : undefined;
};

/** The folder of the installed package named `name` that this builder runs with, found from where Node resolves its entry. */
const shippedFolder = (name: string): string | undefined => {
  const here = dirname(fileURLToPath(import.meta.url));
  let found: string | undefined;

  if (name === CONVERT_PACKAGE_NAMES.blocksBuilder) {
    found = foldersUp(here).find((dir) => nameOf(dir) === name);
  } else {
    try {
      const entry = createRequire(import.meta.url).resolve(name);

      found = foldersUp(dirname(entry)).find((dir) => nameOf(dir) === name);
    } catch {
      found = undefined;
    }
  }

  return found;
};

/** `^1.2.3` for a version, and any version (`*`) when there is none to name. */
const caret = (version: string | undefined): string =>
  version ? `^${version}` : "*";

/**
 * The range to write for `name` in the package at `folder` when the package lists none, so the next install gets it:
 * `workspace:*` when the package is a member of a pnpm workspace that holds a package of that name (the registry's own layout), else the
 * version that is installed for the package (`^1.2.3`), else the version this builder ships with (`block convert` runs
 * from the builder, whose own dependency on blocks.core is the version that works with it).
 *
 * @param folder The package folder.
 * @param name The package to add.
 */
export const rangeFor = (folder: string, name: string): string => {
  const root = workspaceHolding(folder);
  const held = root ? workspacePackageFolder(root, name) : undefined;
  let range: string | undefined;

  if (root && held) {
    range = existsSync(join(root, "pnpm-workspace.yaml"))
      ? WORKSPACE_RANGE
      : caret(versionOf(held));
  } else {
    const shipped = shippedFolder(name);
    const version =
      installedVersion(folder, name) ??
      (shipped ? versionOf(shipped) : undefined);

    range = caret(version);
  }

  return range;
};

/** The folder of the workspace's own copy of `name`, as `pnpm install` would link it, or `undefined` outside a workspace that has it. */
export const workspaceCopyOf = (
  folder: string,
  name: string,
): string | undefined => {
  const root = workspaceHolding(folder);

  return root ? workspacePackageFolder(root, name) : undefined;
};

/**
 * The command that installs the package's dependencies, from the lockfile the project keeps (`pnpm install` for
 * `pnpm-lock.yaml`), else the words "your package manager's install" when none is found.
 */
export const installCommand = (folder: string): string => {
  const found = foldersUp(folder)
    .flatMap((dir) =>
      INSTALLERS.filter(([lockfile]) => existsSync(join(dir, lockfile))),
    )
    .at(0);

  return found?.[1] ?? "your package manager's install";
};
