import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { parseManifest } from "./lint/folders.js";

const PNPM_WORKSPACE = "pnpm-workspace.yaml";

/** The `workspaces` of a `package.json` (npm and yarn: a list, or `{ packages: [...] }`), or `undefined`. */
const manifestWorkspaces = (dir: string): unknown[] | undefined => {
  let workspaces: unknown;

  try {
    workspaces = (
      JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as {
        workspaces?: unknown;
      }
    ).workspaces;
  } catch {
    workspaces = undefined;
  }
  const packages = Array.isArray(workspaces)
    ? workspaces
    : (workspaces as { packages?: unknown } | undefined)?.packages;

  return Array.isArray(packages) ? packages : undefined;
};

/**
 * The repo root above `file`: the nearest folder with a `pnpm-workspace.yaml`, or with a `package.json` that
 * declares `workspaces` (npm, yarn); `undefined` outside a workspace.
 */
export const workspaceRootOf = (file: string): string | undefined => {
  let dir = dirname(file);

  while (
    !existsSync(join(dir, PNPM_WORKSPACE)) &&
    !manifestWorkspaces(dir) &&
    dirname(dir) !== dir
  ) {
    dir = dirname(dir);
  }

  return existsSync(join(dir, PNPM_WORKSPACE)) || manifestWorkspaces(dir)
    ? dir
    : undefined;
};

/**
 * The package globs of the workspace at `root`: the list under `packages:` in `pnpm-workspace.yaml` (read line by
 * line: a block list, comments allowed), else the `workspaces` of its `package.json`. Empty when none can be read.
 */
export const workspaceGlobs = (root: string): string[] => {
  const pnpm = join(root, PNPM_WORKSPACE);

  if (!existsSync(pnpm)) {
    return (manifestWorkspaces(root) ?? []).filter(
      (glob): glob is string => typeof glob === "string",
    );
  }
  const list =
    /^packages:\r?\n((?:[ \t#-].*\r?\n|\r?\n)*)/m.exec(
      `${readFileSync(pnpm, "utf8")}\n`,
    )?.[1] ?? "";

  return [...list.matchAll(/^\s*-\s*["']?([^"'\s#]+)/gm)].map(
    ([, glob]) => glob as string,
  );
};

const escapeRegExp = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A glob segment as a regular expression for one folder name: `*` is any run of characters but `/`. */
const segmentPattern = (part: string): RegExp =>
  new RegExp(`^${part.split("*").map(escapeRegExp).join("[^/]*")}$`);

/** The realpath of `path`, or `undefined` when it does not exist. */
const realOf = (path: string): string | undefined => {
  let real: string | undefined;

  try {
    real = realpathSync(path);
  } catch {
    real = undefined;
  }

  return real;
};

/** A glob segment with syntax beyond `*` and `**` (braces, `?`, a class, an extglob), which the member lookup does not read. */
export const GLOB_SYNTAX = /[{}?[\]()]/;

/**
 * The folders a workspace glob names. `*` is one folder level, `**` any depth, a name with `*` in it a pattern; a
 * `.` or `..` segment names nothing. A link to a folder is not followed (a loop of links cannot run for ever), so a
 * package that is a link is not a member.
 */
const expandGlob = (
  base: string,
  parts: readonly string[],
  subfolders: (dir: string) => string[],
): string[] => {
  const [part, ...rest] = parts;
  const below = (dir: string): string[] =>
    subfolders(dir).flatMap((sub) => [sub, ...below(sub)]);
  let found: string[];

  if (part === undefined) {
    found = [base];
  } else if (part === "." || part === ".." || GLOB_SYNTAX.test(part)) {
    // a segment the reader does not know (braces, `?`, a class, an extglob) names no member: the cautious side
    found = [];
  } else if (part === "**") {
    found = [base, ...below(base)].flatMap((dir) =>
      expandGlob(dir, rest, subfolders),
    );
  } else if (part.includes("*")) {
    const name = segmentPattern(part);

    found = subfolders(base)
      .filter((dir) => name.test(basename(dir)))
      .flatMap((dir) => expandGlob(dir, rest, subfolders));
  } else {
    found = expandGlob(join(base, part), rest, subfolders);
  }

  return found;
};

/** The folders directly under `dir` that can hold a package, each folder read once. */
const folderLister = (): ((dir: string) => string[]) => {
  const known = new Map<string, string[]>();

  return (dir) => {
    if (!known.has(dir)) {
      known.set(
        dir,
        existsSync(dir)
          ? readdirSync(dir, { withFileTypes: true })
              .filter(
                (entry) =>
                  entry.isDirectory() &&
                  entry.name !== "node_modules" &&
                  !entry.name.startsWith("."),
              )
              .map((entry) => join(dir, entry.name))
          : [],
      );
    }

    return known.get(dir) as string[];
  };
};

/** The segments of a glob with each run of consecutive double-star segments made one. */
const segmentsOf = (glob: string): string[] =>
  glob
    .split("/")
    .filter(Boolean)
    .filter((part, at, all) => !(part === "**" && all[at - 1] === "**"));

/**
 * A `!` glob of the workspace as a test on a folder's path from the root: `**` crosses folders and `*` does not. A
 * folder below a match is excluded with it only when the glob ends in `**` (as pnpm reads `!**` + `/fixtures/**`);
 * `!packages/a` leaves `packages/a/b` a member.
 */
const excluder = (glob: string): ((path: string) => boolean) => {
  const source = glob
    .slice(1)
    .split("/")
    .filter(Boolean)
    .map((part) =>
      part === "**" ? "\\0" : part.split("*").map(escapeRegExp).join("[^/]*"),
    )
    .join("/")
    .replaceAll("/\\0/", "(?:/|/.*/)")
    .replaceAll("\\0/", "(?:.*/)?")
    .replaceAll("/\\0", "(?:/.*)?")
    .replaceAll("\\0", ".*");
  const pattern = new RegExp(`^${source}$`);

  return (path) => pattern.test(path);
};

/**
 * The folders of the workspace at `root`: those its package globs name (`workspaceGlobs`), less those a `!` glob
 * names, that are real folders inside the root (a match whose real path is outside it is dropped).
 */
export const workspaceMembers = (root: string): string[] => {
  const globs = workspaceGlobs(root);
  const exclusions = globs.filter((glob) => glob.startsWith("!"));
  const excluded = exclusions.map(excluder);
  const list = folderLister();
  const realRoot = realOf(root);
  const inside = (folder: string): boolean => {
    const real = realOf(folder);

    return (
      real !== undefined &&
      realRoot !== undefined &&
      (real === realRoot || real.startsWith(`${realRoot}${sep}`))
    );
  };

  // an exclusion the reader does not read exactly (braces, `?`, a class, a `.` or `..` segment, a backslash) would
  // be read wrongly, and a copy it meant to leave out could be taken for the package: no member, the cautious side,
  // as for an include
  if (
    exclusions.some(
      (glob) =>
        GLOB_SYNTAX.test(glob) ||
        glob.includes("\\") ||
        glob
          .slice(1)
          .split("/")
          .some((segment) => segment === "." || segment === ".."),
    )
  ) {
    return [];
  }

  return [
    ...new Set(
      globs
        .filter((glob) => !glob.startsWith("!"))
        .flatMap((glob) => expandGlob(root, segmentsOf(glob), list)),
    ),
  ].filter(
    (folder) =>
      inside(folder) &&
      !excluded.some((test) =>
        test(relative(root, folder).split(sep).join("/")),
      ),
  );
};

/** Whether `folder` is one of the folders the workspace at `root` holds. */
export const isWorkspaceMember = (root: string, folder: string): boolean => {
  const real = realOf(folder);

  return (
    real !== undefined &&
    workspaceMembers(root).some((member) => realOf(member) === real)
  );
};

/**
 * The folder of the workspace package named `name` among the members of the workspace at `root`, or `undefined`
 * when no member has the name. It reads the members the globs name, not every folder under the root as
 * `block lint` does: a copy a `!` glob excludes is not the package.
 */
export const workspacePackageFolder = (
  root: string,
  name: string,
): string | undefined =>
  workspaceMembers(root).find(
    (folder) => parseManifest(join(folder, "package.json"))?.name === name,
  );

/** The `version` of the `package.json` in `folder`, or `undefined` when it has none or cannot be read. */
export const versionOf = (folder: string): string | undefined => {
  const version = parseManifest(join(folder, "package.json"))?.version;

  return typeof version === "string" ? version : undefined;
};

/** The `name` of the `package.json` in `folder`, or `undefined` when it has none or cannot be read. */
export const nameOf = (folder: string): string | undefined => {
  const name = parseManifest(join(folder, "package.json"))?.name;

  return typeof name === "string" ? name : undefined;
};
