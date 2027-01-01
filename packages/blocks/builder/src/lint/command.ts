import { existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { workspaceRootOf } from "../workspace-root.ts";
import {
  foldersUnder,
  formatProblem,
  lintFolders,
  type LintReport,
} from "./folders.ts";
import { readLintSettings } from "./settings.ts";

const plural = (count: number, word: string): string =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/** The lines `block lint` prints for a report: each finding, then a summary. */
export const reportLines = (report: LintReport): string[] =>
  report.problems.length > 0
    ? [
        ...report.problems.map(formatProblem),
        `\n${plural(report.problems.length, "block convention problem")}. The rules are listed under "Linting blocks" in the README of @behivetech/blocks.builder.`,
      ]
    : [
        `Block conventions: ${plural(report.blockFiles, "block file")} in ${plural(report.folders, "folder")} OK`,
      ];

/**
 * The folders to read for the arguments, or why one cannot be: an option the command does not have, a path that is
 * not there (a misspelled folder must not pass as "nothing to check"). A file names its folder.
 */
const foldersFor = (
  args: readonly string[],
  cwd: string,
): { folders: string[] } | { error: string } => {
  const unknown = args.find((arg) => arg.startsWith("-"));
  const missing = args.find((arg) => !existsSync(resolve(cwd, arg)));
  let result: { folders: string[] } | { error: string };

  if (unknown !== undefined) {
    result = { error: `block lint takes folders only, not "${unknown}"` };
  } else if (missing !== undefined) {
    result = { error: `${missing} does not exist` };
  } else {
    result = {
      folders: (args.length > 0 ? args : ["."]).flatMap((path) => {
        const full = resolve(cwd, path);

        return statSync(full).isDirectory()
          ? foldersUnder(full)
          : [dirname(full)];
      }),
    };
  }

  return result;
};

/**
 * Runs `block lint` on the folders under each of `args` (the current folder when there are none), in `cwd`; returns
 * the exit code: 0 when every rule passes, 1 on a finding, 2 when an argument or the settings cannot be read.
 */
export const runLint = (args: readonly string[], cwd: string): number => {
  const root = workspaceRootOf(join(cwd, "package.json")) ?? cwd;
  let code = 2;

  try {
    const settings = readLintSettings(root);
    const given = foldersFor(args, cwd);

    if ("error" in given) {
      console.error(given.error);
    } else {
      const report = lintFolders(given.folders, { root, settings });

      for (const line of reportLines(report)) {
        (report.problems.length > 0 ? console.error : console.log)(line);
      }
      code = report.problems.length > 0 ? 1 : 0;
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
  }

  return code;
};
