import { relative, sep } from "node:path";

import { OUTPUT_FOLDERS, SKIPPED_FOLDERS } from "./constants.js";

const BLOCK_FILE = /\.block\.ts$/;

/** Folders never searched for block files, besides any that starts with a dot (.git, .claude worktrees, .turbo, .next). */
const SKIPPED: ReadonlySet<string> = new Set(SKIPPED_FOLDERS);

/** Folders that hold build output or dependencies, whose files are never sources, besides any that starts with a dot. */
const OUTPUT: ReadonlySet<string> = new Set(OUTPUT_FOLDERS);

/**
 * Whether a folder name is output, not source. `block convert` looks for what still names a stylesheet in every source
 * folder, fixtures and tests included (a test that imports it must keep it), so it skips this and no more.
 */
export const isOutputName = (name: string): boolean =>
  OUTPUT.has(name) || name.startsWith(".");

/** Whether a file or folder name is left out of every search for block files and every watch. */
export const isSkippedName = (name: string): boolean =>
  SKIPPED.has(name) || name.startsWith(".");

/** Whether `name` is a block source file (`<name>.block.ts`). */
export const isBlockSourceName = (name: string): boolean =>
  BLOCK_FILE.test(name);

/** Whether a folder the build skips (a fixture, a mock, a test) lies between `root` and `file`. */
export const isInSkippedFolder = (root: string, file: string): boolean =>
  relative(root, file).split(sep).some(isSkippedName);

/**
 * Whether `file` is a block source the builder takes: it ends in `.block.ts` and no folder between `root`
 * and it is skipped. `findBlockFiles` and the watcher both use it, so they agree on what a block file is.
 */
export const isBlockSourcePath = (root: string, file: string): boolean =>
  isBlockSourceName(file) && !isInSkippedFolder(root, file);
