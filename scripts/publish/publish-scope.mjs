import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";
import { PUBLISHED_ROOT } from "../lib/layout.mjs";

/**
 * The publish scope: only the packages under `packages/` ever go to a registry
 * (`isPublishedFolder`). Every other package of the workspace, and the root,
 * is `"private": true`. The flag is what `pnpm publish -r` obeys wherever a
 * package lives, so `publishScopeViolations` lists the packages outside
 * `packages/` that lack it.
 */

/** The workspace's package globs, `pnpm-workspace.yaml#packages`. */
const workspaceGlobs = (root) => {
  const lines = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8").split(
    "\n",
  );
  const start = lines.findIndex((line) => /^packages:\s*$/.test(line));
  if (start === -1)
    throw new Error("pnpm-workspace.yaml: the `packages:` list is missing.");

  const globs = [];
  for (const line of lines.slice(start + 1)) {
    const item = /^\s+-\s+["']?([^"'#\s]+)["']?\s*(#.*)?$/.exec(line);
    if (item) globs.push(item[1]);
    else if (/^\s*(#.*)?$/.test(line))
      continue; // blank or comment, at any column
    else if (/^[A-Za-z_"']/.test(line))
      break; // the next top-level key
    else
      throw new Error(
        "pnpm-workspace.yaml: a line of `packages:` is not one this check reads; extend scripts/lib/publish-scope.mjs.",
      );
  }
  if (globs.length === 0)
    throw new Error("pnpm-workspace.yaml: `packages:` lists no glob.");

  return globs;
};

/**
 * Refuses a workspace folder that is, or sits under, a symlink: changesets
 * follows it, so the check would have to as well. Real folders only.
 */
const assertNoSymlink = (root, folder) => {
  folder
    .split("/")
    .filter(Boolean)
    .reduce((path, segment) => {
      const next = join(path, segment);
      if (existsSync(next) && lstatSync(next).isSymbolicLink())
        throw new Error(
          `${folder} is, or is under, a symlink (${segment}); workspace folders must be real folders.`,
        );
      return next;
    }, root);
};

/** The visible subdirectories of a directory (symlinks included, so they are refused later); a missing directory has none. */
const subdirs = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter(
          (entry) =>
            (entry.isDirectory() || entry.isSymbolicLink()) &&
            !entry.name.startsWith("."),
        )
        .map((entry) => entry.name)
        .sort()
    : [];

/**
 * Expands one glob made of literal segments and `*` (the only forms this
 * workspace uses). Anything else (`**`, `!`, braces) throws: a rule that
 * cannot read the workspace must fail, never skip a package.
 */
const expandGlob = (root, glob) => {
  if (
    !/^[\w.@-]+(\/([\w.@-]+|\*))*$/.test(glob) ||
    glob.split("/").some((segment) => segment === "." || segment === "..")
  )
    throw new Error(
      `pnpm-workspace.yaml: the glob "${glob}" is not one this check reads (literal folders and "*" only); extend scripts/lib/publish-scope.mjs.`,
    );

  return glob
    .split("/")
    .reduce(
      (folders, segment) =>
        folders.flatMap((folder) =>
          segment === "*"
            ? subdirs(join(root, folder)).map((name) => `${folder}/${name}`)
            : [folder === "" ? segment : `${folder}/${segment}`],
        ),
      [""],
    );
};

/**
 * Every workspace package folder, from the repository root, by the globs of
 * `pnpm-workspace.yaml`, plus the root (`"."`) itself.
 *
 * @param {string} root Absolute path of the repository root.
 * @returns {string[]} Folders that hold a package.json, root first.
 */
export const workspaceFolders = (root) => {
  const folders = new Set(
    workspaceGlobs(root).flatMap((glob) => expandGlob(root, glob)),
  );

  const found = [...folders]
    .filter((folder) => existsSync(join(root, folder, "package.json")))
    .sort();
  found.forEach((folder) => assertNoSymlink(root, folder));

  return [".", ...found];
};

/** Whether a folder from the repository root is inside `packages/`. */
export const isPublishedFolder = (folder) => {
  const [first, ...rest] = posix
    .normalize(folder.split(sep).join("/"))
    .split("/");

  return first === PUBLISHED_ROOT && rest.length > 0 && !rest.includes("..");
};

/**
 * The packages that break the publish scope: outside `packages/` and not
 * `"private": true`, so a publish of the workspace would send them to a registry.
 *
 * @param {string} root Absolute path of the repository root.
 * @returns {{ folder: string, name: string }[]} One entry per violation.
 */
export const publishScopeViolations = (root) =>
  workspaceFolders(root)
    .filter((folder) => !isPublishedFolder(folder))
    .map((folder) => ({
      folder,
      manifest: JSON.parse(
        readFileSync(join(root, folder, "package.json"), "utf8"),
      ),
    }))
    .filter(({ manifest }) => manifest.private !== true)
    .map(({ folder, manifest }) => ({
      folder,
      name: manifest.name ?? "(unnamed)",
    }));

/**
 * The same rule over pnpm's own list of the workspace (`pnpm ls -r --depth -1
 * --json`: each package's `path`, `name` and `private`): a second list, made
 * independently of this file's reading of `pnpm-workspace.yaml`. It is a
 * backup, not the publisher's exact list: `changeset publish` finds packages
 * with its own finder, and pnpm skips folders such as `bower_components`,
 * which the first check does walk. Fails closed: output
 * that is not a non-empty list of packages with a path throws.
 *
 * @param {string} root Absolute path of the repository root.
 * @param {string} json The output of `pnpm ls -r --depth -1 --json`.
 * @returns {{ folder: string, name: string }[]} One entry per violation.
 */
export const publishScopeViolationsFromPnpm = (root, json) => {
  let list;
  try {
    list = JSON.parse(json);
  } catch {
    throw new Error("pnpm's package list is not JSON.");
  }
  if (!Array.isArray(list) || list.length === 0)
    throw new Error("pnpm's package list is empty or not a list.");
  if (list.some((entry) => typeof entry?.path !== "string" || !entry.path))
    throw new Error("pnpm's package list has an entry without a path.");

  return list
    .map((entry) => ({
      folder: relative(root, entry.path).split(sep).join("/") || ".",
      name: entry.name ?? "(unnamed)",
      isPrivate: entry.private === true,
    }))
    .filter(({ folder, isPrivate }) => !isPublishedFolder(folder) && !isPrivate)
    .map(({ folder, name }) => ({ folder, name }));
};
