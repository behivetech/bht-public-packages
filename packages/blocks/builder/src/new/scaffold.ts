import {
  closeSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
  type Stats,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { blockFiles } from "./templates.js";

/** What `scaffoldBlock` needs to write a component. */
export interface ScaffoldOptions {
  /** The component's name in kebab-case: `status-chip`. */
  readonly name: string;
  /** The folder the component's own folder (named after it) is made in. */
  readonly parent: string;
  /** The prefix of the root class (`BHT__StatusChip`); none gives the bare `StatusChip`. */
  readonly prefix?: string;
  /** Whether to write the React Native renderer and its spec. */
  readonly native: boolean;
  /** Add the `"use client"` directive to the web renderer (a Next app's client component). */
  readonly client?: boolean;
}

/** The directive a client component's web renderer starts with. */
const USE_CLIENT = '"use client";\n\n';

/** Whether `path` is a symbolic link, one that leads nowhere included. */
const isLink = (path: string): boolean => {
  let link = false;

  try {
    link = lstatSync(path).isSymbolicLink();
  } catch {
    // nothing there
  }

  return link;
};

/** Whether `folder` is still the real folder `known` was read from: not a link, and the same device and inode. */
const isSameFolder = (folder: string, known: Stats): boolean => {
  let same = false;

  try {
    const now = lstatSync(folder);

    same = now.isDirectory() && now.dev === known.dev && now.ino === known.ino;
  } catch {
    // gone
  }

  return same;
};

/** `folder` and each folder above it that does not exist yet, top-down: the levels a recursive `mkdirSync` would make. */
const missingFolders = (folder: string): string[] => {
  const missing: string[] = [];
  let dir = folder;

  while (!existsSync(dir) && dirname(dir) !== dir) {
    missing.unshift(dir);
    dir = dirname(dir);
  }

  return missing;
};

/** A folder this run made, with what `lstat` said right after: the undo removes it only while it is still that one. */
interface MadeFolder {
  readonly path: string;
  readonly known: Stats;
}

/**
 * Removes `made` deepest first. A folder is removed only while it is still the one this run made (a directory, not a
 * link, the same device and inode); the first that was swapped, or is not empty (something else wrote into it),
 * stops the climb.
 */
const removeMade = (made: readonly MadeFolder[]): void => {
  for (const { path, known } of [...made].reverse()) {
    try {
      if (!isSameFolder(path, known)) {
        break;
      }
      rmdirSync(path);
    } catch {
      break;
    }
  }
};

/**
 * Makes `folder` and the folders above it one level at a time, top-down, and returns the ones this call made: a level
 * that already exists (`EEXIST`, made by someone else since the check) is not this run's and is never undone. When a
 * level cannot be made, the ones made so far are removed before the error is thrown again.
 */
const makeFolders = (folder: string): MadeFolder[] => {
  const made: MadeFolder[] = [];

  try {
    missingFolders(folder).forEach((dir) => {
      try {
        mkdirSync(dir);
        made.push({ path: dir, known: lstatSync(dir) });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
          throw error;
        }
      }
    });
  } catch (error) {
    removeMade(made);
    throw error;
  }

  return made;
};

/**
 * Writes `files` (path and text) as new files, each refused when it exists, and undoes this run when one fails: the
 * files it created are deleted, and the folders this run made (`folder` and those above it, recorded as each was made),
 * before the error is thrown again. A file counts as created from the moment it is opened, so a write that fails
 * halfway leaves nothing. The undo deletes only while `folder` is still the folder this run made or found (not
 * swapped for a link or another folder), removes each made folder only while it is still the one this run made, and a
 * failure of the undo never replaces the error that caused it.
 */
export const writeNewFiles = (
  folder: string,
  files: readonly { path: string; text: string }[],
): void => {
  const madeFolders = makeFolders(folder);
  const created: string[] = [];
  let known: Stats;

  try {
    known = lstatSync(folder);
  } catch (error) {
    removeMade(madeFolders);
    throw error;
  }

  try {
    files.forEach(({ path, text }) => {
      // `wx` refuses a file that appeared since the check, a link included, rather than writing through it
      const descriptor = openSync(path, "wx");

      created.push(path);
      try {
        // given a descriptor, writeFileSync loops until every byte is written and throws on the error after a partial write
        writeFileSync(descriptor, text);
      } finally {
        closeSync(descriptor);
      }
    });
  } catch (error) {
    if (isSameFolder(folder, known)) {
      created.forEach((path) => {
        try {
          unlinkSync(path);
        } catch {
          // keep the error that caused the undo
        }
      });
      removeMade(madeFolders);
    }
    throw error;
  }
};

/**
 * Writes a new block component to `<parent>/<name>/`: its block, web renderer and spec and, when `native`, the
 * React Native renderer and spec. It writes nothing unless every file is new (a failed write is undone): an existing
 * file is never overwritten, a component folder that is a link is refused, and the name cannot reach outside the
 * folder, since it is kebab-case.
 *
 * @returns the paths written.
 * @throws Error on a name or prefix that is not allowed, a link in place of the folder, or a file that already exists.
 */
export const scaffoldBlock = (options: ScaffoldOptions): string[] => {
  const { name, parent, prefix, native, client } = options;
  const folder = join(resolve(parent), name);
  const files = blockFiles({ name, prefix, native }).map(({ file, text }) => ({
    path: join(folder, file),
    text: client && file === `${name}.tsx` ? `${USE_CLIENT}${text}` : text,
  }));

  // lstat, not existsSync: a link to nothing "does not exist" but is still in the way
  if (isLink(folder)) {
    throw new Error(
      `${folder} is a link (or a dangling one): nothing was written (the component's folder must be a real folder, or not exist)`,
    );
  }
  const existing = files.filter(({ path }) => existsSync(path));

  if (existing.length > 0) {
    throw new Error(
      `${existing.map(({ path }) => path).join(", ")} already exist${existing.length === 1 ? "s" : ""}: nothing was written`,
    );
  }

  writeNewFiles(folder, files);

  return files.map(({ path }) => path);
};
