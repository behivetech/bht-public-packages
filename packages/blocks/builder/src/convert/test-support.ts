import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { format } from "node:util";
import { compile } from "sass";
import { vi } from "vitest";
import { runBlock } from "../block-command.js";
import { renderBlockFile } from "../build-file.js";
import { checkBlockFolder } from "../lint/conventions.js";
import { workspaceManifests } from "../lint/folders.js";
import { convertStylesheet, type Conversion } from "./convert.js";
import { withoutGlobal } from "./read-stylesheet.js";
export { differences } from "./css-compare.js";

const HERE = dirname(fileURLToPath(import.meta.url));

/** The builder package. */
export const PACKAGE = join(HERE, "..", "..");

/** The repo root. */
export const REPO = join(PACKAGE, "..", "..", "..");

/**
 * Makes a scratch folder in the OS temp folder (so no linter or watcher of the repo sees it), with the builder's
 * `node_modules` linked in so a block file there resolves `@behivetech/blocks.core`; the caller removes it.
 */
export const scratchFolder = (): string => {
  const folder = mkdtempSync(join(tmpdir(), "block-convert-"));

  writeFileSync(join(folder, "package.json"), '{"type":"module"}\n');
  symlinkSync(
    join(PACKAGE, "node_modules"),
    join(folder, "node_modules"),
    "dir",
  );

  return folder;
};

export const removeFolder = (folder: string): void =>
  rmSync(folder, { recursive: true, force: true });

/**
 * Runs `block` in this process, as `cli.ts` does, with what it prints captured: the exit code and the output
 * a spawned command would give, without starting tsx and the builder again for every call.
 */
export const runCommand = async (
  argv: readonly string[],
  cwd: string,
): Promise<{ status: number; stdout: string; stderr: string }> => {
  const printed = { log: [] as string[], error: [] as string[] };
  const capture = (stream: "log" | "error") =>
    vi
      .spyOn(console, stream)
      .mockImplementation((...args) => printed[stream].push(format(...args)));
  const spies = [capture("log"), capture("error")];

  try {
    const status = await runBlock(argv, cwd);

    return {
      status,
      stdout: printed.log.join("\n"),
      stderr: printed.error.join("\n"),
    };
  } finally {
    spies.forEach((spy) => spy.mockRestore());
  }
};

/** Writes `files` (name to text) into a scratch folder and converts `<name>.module.scss` there. */
export const convertFiles = async (
  folder: string,
  files: Readonly<Record<string, string>>,
  name: string,
): Promise<Conversion> => {
  Object.entries(files).forEach(([file, text]) =>
    writeFileSync(join(folder, file), text),
  );

  return convertStylesheet({
    stylesheet: join(folder, `${name}.module.scss`),
    repoRoot: REPO,
  });
};

/** What Sass compiles a stylesheet to, with the CSS-modules `:global(x)` wrapper off as the registry build writes it. */
export const compiled = (stylesheet: string): string =>
  withoutGlobal(
    compile(stylesheet, {
      loadPaths: [
        join(REPO, "node_modules"),
        dirname(stylesheet),
        join(dirname(stylesheet), "node_modules"),
      ],
      quietDeps: true,
    }).css,
  );

/** The CSS the builder writes for a converted block file. */
export const built = (blockPath: string): Promise<string> =>
  renderBlockFile(blockPath);

export interface Problem {
  readonly file: string;
  readonly line: number;
  readonly rule: string;
  readonly message: string;
}

/** The repo folders whose packages the conventions resolve by name. */
const WORKSPACE_FOLDERS = ["packages", "packages-local", "apps"];

/** What `pnpm check:blocks` (`block lint`) finds in a folder holding these files (name to text). */
export const blockConventions = (
  files: Readonly<Record<string, string>>,
): Problem[] =>
  // a real resolver, so the cross-package stylesheet rule runs as `pnpm check:blocks` runs it
  checkBlockFolder(files, {
    workspacePackage: workspaceManifests(
      WORKSPACE_FOLDERS.map((folder) => join(REPO, folder)),
    ),
  });
