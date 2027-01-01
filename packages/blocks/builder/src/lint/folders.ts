// Reading the folders `block lint` checks: a folder's own files, its package, the packages around it, and the files of
// other folders that import its blocks. Plain Node and the lint rules only, so the repository's `pnpm check:blocks` loads
// it from source.

import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { SKIPPED_FOLDERS } from "../constants.ts";
import {
  checkBlockFolder,
  isAppManifest,
  isNativeOnlyManifest,
  isRouteFolder,
  type OutsideSource,
} from "./conventions.ts";
import type { PackageManifest } from "./packaging.ts";
import { appRootOf, NO_SETTINGS, type LintSettings } from "./settings.ts";
import {
  BLOCK_FILE,
  GENERATED,
  NOT_A_COMPONENT,
  SOURCE,
  type FileProblem,
} from "./syntax.ts";

/** A file the lint reads: a block, a component, a component stylesheet or a plain stylesheet. */
const CHECKED = /\.(?:tsx?|module\.scss|css)$/;

/** Whether a file name is one the lint reads (`package.json` is read too, for the packaging rules). */
export const isCheckedFile = (name: string): boolean => CHECKED.test(name);

/** Whether a folder name is left out of every search: build output, test fixtures, and dot folders. */
export const isSkippedFolder = (name: string): boolean =>
  (SKIPPED_FOLDERS as readonly string[]).includes(name) || name.startsWith(".");

/** The folder's own files the lint reads: name to text. A folder that is gone has none. */
export const readFolder = (folder: string): Record<string, string> =>
  existsSync(folder)
    ? Object.fromEntries(
        readdirSync(folder, { withFileTypes: true })
          .filter(
            (entry) =>
              entry.isFile() &&
              (isCheckedFile(entry.name) || entry.name === "package.json"),
          )
          .map((entry) => [
            entry.name,
            readFileSync(join(folder, entry.name), "utf8"),
          ]),
      )
    : {};

/** Every folder under `folder` (itself included) that holds a file the lint reads, as absolute paths, sorted. */
export const foldersUnder = (folder: string): string[] => {
  const found: string[] = [];
  const visit = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true });

    if (entries.some((entry) => entry.isFile() && isCheckedFile(entry.name))) {
      found.push(dir);
    }
    for (const entry of entries) {
      if (entry.isDirectory() && !isSkippedFolder(entry.name)) {
        visit(join(dir, entry.name));
      }
    }
  };

  if (existsSync(folder)) {
    visit(resolve(folder));
  }

  return found.sort();
};

/** Whether a path is a regular file; a symlink is not one, so a linked `package.json` is no manifest. */
const isFile = (file: string): boolean =>
  existsSync(file) && lstatSync(file).isFile();

export const parseManifest = (file: string): PackageManifest | undefined => {
  let manifest: PackageManifest | undefined;

  try {
    manifest = JSON.parse(readFileSync(file, "utf8")) as PackageManifest;
  } catch {
    manifest = undefined;
  }

  return manifest;
};

/** The nearest `package.json` above a folder (its own included): the folder of its package and what it says. */
export interface Owner {
  readonly dir: string;
  readonly manifest: PackageManifest;
}

/** Finds the package a folder belongs to, remembering what it read. */
export const ownerFinder = (): ((folder: string) => Owner | undefined) => {
  const known = new Map<string, Owner | undefined>();
  const find = (folder: string): Owner | undefined => {
    if (!known.has(folder)) {
      const file = join(folder, "package.json");
      const own = isFile(file) ? parseManifest(file) : undefined;
      const above = dirname(folder);
      let owner: Owner | undefined;

      // a nameless `package.json` (a `{ "type": "module" }` marker) is not the package
      if (own && typeof own.name === "string") {
        owner = { dir: folder, manifest: own };
      } else if (above !== folder) {
        owner = find(above);
      }
      known.set(folder, owner);
    }

    return known.get(folder);
  };

  return find;
};

/** The parsed `package.json` of every package under the given folders, by name, read once when first asked. */
export const workspaceManifests = (
  folders: readonly string[],
): ((name: string) => PackageManifest | undefined) => {
  let packages: Map<string, PackageManifest> | undefined;
  const collect = (dir: string, into: Map<string, PackageManifest>): void => {
    const entries = readdirSync(dir, { withFileTypes: true });
    const manifest = entries.some(
      (entry) => entry.name === "package.json" && entry.isFile(),
    )
      ? parseManifest(join(dir, "package.json"))
      : undefined;

    if (typeof manifest?.name === "string" && !into.has(manifest.name)) {
      into.set(manifest.name, manifest);
    }
    for (const entry of entries) {
      if (entry.isDirectory() && !isSkippedFolder(entry.name)) {
        collect(join(dir, entry.name), into);
      }
    }
  };

  return (name) => {
    if (!packages) {
      packages = new Map();
      for (const folder of folders.filter((one) => existsSync(one))) {
        collect(folder, packages);
      }
    }

    return packages.get(name);
  };
};

const BLOCK_SPECIFIER =
  /^\.{1,2}\/(?:[^"']*\/)?([^/"']+\.block)(?:\.(?:web|native))?(?:\.[jt]s)?$/;

/** A source file that imports a block by a relative path: its text, and the folders those paths lead to. */
interface Importer {
  readonly text: string;
  readonly targets: ReadonlySet<string>;
}

const RELATIVE_BLOCK_IMPORT =
  /["'](\.{1,2}\/[^"'\n]*\.block(?:\.(?:web|native))?(?:\.[jt]s)?)["']/g;

/** The source files of a package, by absolute path, that import a block by a relative path. */
const importerCandidates = (packageDir: string): Map<string, Importer> => {
  const found = new Map<string, Importer>();
  const visit = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);

      if (entry.isDirectory() && !isSkippedFolder(entry.name)) {
        visit(path);
      } else if (
        entry.isFile() &&
        SOURCE.test(entry.name) &&
        !BLOCK_FILE.test(entry.name) &&
        !GENERATED.test(entry.name) &&
        !NOT_A_COMPONENT.test(entry.name)
      ) {
        const text = readFileSync(path, "utf8");

        const targets = new Set(
          [...text.matchAll(RELATIVE_BLOCK_IMPORT)].map(([, specifier]) =>
            dirname(resolve(dirname(path), specifier as string)),
          ),
        );

        if (targets.size > 0) {
          found.set(path, { text, targets });
        }
      }
    }
  };

  visit(packageDir);

  return found;
};

/** What `lintFolders` needs besides the folders. */
export interface LintOptions {
  /** The workspace root (or the project's own folder): folder paths in settings and in the findings are from here. */
  readonly root: string;
  /** The project's exceptions; none when omitted. */
  readonly settings?: LintSettings;
  /** The `package.json` of a workspace package by name; the packages under the root's folders when omitted. */
  readonly workspacePackage?: (name: string) => PackageManifest | undefined;
}

/** A finding, with the folder it is in (from the root, with `/`). */
export interface LintProblem extends FileProblem {
  readonly folder: string;
}

/** What `lintFolders` found. */
export interface LintReport {
  readonly problems: LintProblem[];
  /** The `*.block.ts` files read. */
  readonly blockFiles: number;
  /** The folders read. */
  readonly folders: number;
}

const posixPath = (path: string): string => path.split(sep).join("/");

/**
 * Runs the block conventions on each folder: a block and its component are read together, so give whole folders.
 *
 * @param folders The folders to check, absolute or from `options.root`; a folder that is gone is skipped.
 * @param options The root, the settings and how to find another package.
 */
export const lintFolders = (
  folders: readonly string[],
  options: LintOptions,
): LintReport => {
  const root = resolve(options.root);
  const settings = options.settings ?? NO_SETTINGS;
  const ownerOf = ownerFinder();
  const candidates = new Map<string, Map<string, Importer>>();
  const workspacePackage =
    options.workspacePackage ?? workspaceManifests([root]);
  const problems: LintProblem[] = [];
  let blockFiles = 0;

  // Files of other folders of the package that import this folder's blocks (`../card/card.block`).
  const outsideOf = (
    folder: string,
    files: Readonly<Record<string, string>>,
    packageDir: string,
  ): OutsideSource[] => {
    if (!candidates.has(packageDir)) {
      candidates.set(packageDir, importerCandidates(packageDir));
    }
    const outside: OutsideSource[] = [];

    for (const [path, { text, targets }] of candidates.get(packageDir) ?? []) {
      const from = dirname(path);

      if (from !== folder && targets.has(folder)) {
        outside.push({
          name: posixPath(relative(folder, path)),
          text,
          blockFileOf: (specifier) => {
            const name = BLOCK_SPECIFIER.exec(specifier)?.[1];
            const target = name ? dirname(resolve(from, specifier)) : undefined;

            return name && target === folder && `${name}.ts` in files
              ? `${name}.ts`
              : null;
          },
        });
      }
    }

    return outside;
  };

  const unique = [...new Set(folders.map((one) => resolve(root, one)))];

  for (const given of unique) {
    const files = readFolder(given);
    const names = Object.keys(files);
    const folder = posixPath(relative(root, given));
    const owner = ownerOf(given);
    const inPackage = owner ? posixPath(relative(owner.dir, given)) : "";

    // with `appFolders` the folder's place decides, not the nearest `package.json`, which any folder could add
    const appRoot = settings.appFolders
      ? appRootOf(folder, settings.appFolders)
      : undefined;
    const byLocation = settings.appFolders ? appRoot !== undefined : undefined;
    const inAppPackage = appRoot
      ? posixPath(relative(join(root, appRoot), given))
      : "";

    blockFiles += names.filter((name) => BLOCK_FILE.test(name)).length;
    const found = checkBlockFolder(files, {
      folder,
      inRouteFolder:
        byLocation === undefined
          ? owner
            ? isRouteFolder(inPackage, owner.manifest)
            : false
          : byLocation && isRouteFolder(inAppPackage, {}, true),
      inApp: byLocation ?? (owner ? isAppManifest(owner.manifest) : false),
      nativeOnly: owner ? isNativeOnlyManifest(owner.manifest) : false,
      ...(owner ? { manifest: owner.manifest, inPackage } : {}),
      workspacePackage,
      crossPackageCss: settings.crossPackageCss,
      handWrittenCss: settings.handWrittenCss,
      reachingSelectors: settings.reachingSelectors ?? {},
      outsideSources:
        owner && names.some((name) => BLOCK_FILE.test(name))
          ? outsideOf(given, files, owner.dir)
          : [],
    });

    problems.push(...found.map((problem) => ({ ...problem, folder })));
  }

  for (const path of Object.keys(settings.reachingSelectors ?? {})) {
    const skipped = path.split("/").slice(0, -1).some(isSkippedFolder);
    const gone = !existsSync(join(root, path));

    if (gone || skipped) {
      problems.push({
        file: posix.basename(path),
        folder: posix.dirname(path),
        line: 1,
        rule: "stale-reaching-selectors",
        message: `${path} is listed in the \`reachingSelectors\` setting of \`blocks.lint\` but ${gone ? "the file does not exist" : "it is in a folder the lint never reads"}; remove the entry`,
      });
    }
  }

  return { problems, blockFiles, folders: unique.length };
};

/** The printed form of a finding: `folder/file:line  rule  message`. */
export const formatProblem = (problem: LintProblem): string =>
  `${posix.join(problem.folder, problem.file)}:${problem.line}  ${problem.rule}  ${problem.message}`;
