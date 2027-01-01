import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { checkA11y } from "./a11y-checks.js";
import { a11yOptionsOf } from "./a11y-options.js";
import { A11yError, lineOf, type Finding } from "./a11y-finding.js";
import { isBlockSourceName, isSkippedName } from "./file-filter.js";
import { layerOf } from "./block-layer.js";
import { CSS_IDENTIFIER } from "@behivetech/blocks.core/build";
import { buildCommandFor } from "./build-command.js";
import { loadBlocks } from "./load-blocks.js";
import { compileNative } from "./native-rules.js";
import { formatCss, header, renderBlocks } from "./render-css.js";
import { renderNative } from "./render-native.js";
import { renderWeb } from "./render-web.js";
import { compileWeb } from "./web-structure.js";
import { reportBlock } from "./report.js";
import { shipsNative } from "./ships-native.js";
import { compileBlock } from "./rules.js";
import { BuildError, failAt } from "./build-error.js";

const baseOf = (file: string): string =>
  join(dirname(file), basename(file).replace(/\.block\.ts$/, ""));

/** The CSS file the web builder writes for `<name>.block.ts`: `<name>.block.css` beside it. */
export const cssPathFor = (file: string): string => `${baseOf(file)}.block.css`;

/** The StyleSheet module the native builder writes for `<name>.block.ts`: `<name>.block.native.ts` beside it. */
export const nativePathFor = (file: string): string =>
  `${baseOf(file)}.block.native.ts`;

/** The StructureModule the builder writes for `<name>.block.ts`: `<name>.block.web.ts` beside it, the names, accessibility and `vars` of each block and no style (contract 940). */
export const webPathFor = (file: string): string =>
  `${baseOf(file)}.block.web.ts`;

/** The files written for a block file, by path: the CSS, the web structure module and, where the package ships native, the native module. */
export type BlockOutputs = Readonly<Record<string, string>>;

const formatFailure = (
  file: string,
  what: string,
  error: unknown,
): BuildError =>
  new BuildError(
    file,
    "(file)",
    `the ${what} could not be formatted: ${error instanceof Error ? error.message : String(error)}`,
  );

/** The files of a block file, the report of its escape-hatch uses (contract 4.5, 4.6 and 5.4) and its accessibility findings that do not fail the build. */
interface Compiled {
  readonly outputs: BlockOutputs;
  readonly report: readonly string[];
  readonly notes: readonly string[];
}

/** How a file is compiled: what to compute besides the files, and how strict the accessibility checks are. */
interface CompileOptions {
  /** Builds the escape-hatch report too: only the build command prints it, so a check or a watch rebuild does not compute it. */
  readonly report?: boolean;
  /** Fails on accessibility warnings too (contract D17); errors always fail. */
  readonly strict?: boolean;
}

/**
 * Runs the accessibility checks of every block of a file (contract 7.4). Errors fail the build, and so do
 * warnings under `strict`; what is left is returned to be printed.
 *
 * @throws A11yError listing every failing finding.
 */
const checkBlocks = (
  file: string,
  loaded: ReadonlyArray<{ name: string; definition: unknown }>,
  strict: boolean,
): string[] => {
  const options = a11yOptionsOf(file);
  const findings: Finding[] = loaded.flatMap((block) =>
    checkA11y(block.name, block.definition, file, options),
  );
  const failing = findings.filter(
    (finding) =>
      finding.level === "error" || (strict && finding.level === "warning"),
  );

  if (failing.length > 0) {
    throw new A11yError(file, failing);
  }

  return findings.map((finding) => lineOf(file, finding));
};

const compileFile = async (
  file: string,
  options: CompileOptions = {},
): Promise<Compiled> => {
  const loaded = await loadBlocks(file);

  loaded.forEach((block) => {
    if (!CSS_IDENTIFIER.test(block.name)) {
      throw failAt({ file, path: block.name }, "is not a valid class name");
    }
  });
  const css = loaded.map((block) =>
    compileBlock(block.name, block.definition, file),
  );
  const notes = checkBlocks(file, loaded, options.strict === true);
  const report = options.report
    ? loaded.flatMap((block) => reportBlock(block.name, block.definition, file))
    : [];
  const cssOut = cssPathFor(file);
  const outputs: Record<string, string> = {
    [cssOut]: await formatCss(
      `${header(basename(file), buildCommandFor(file))}\n\n${renderBlocks(css, layerOf(file))}\n`,
      cssOut,
    ).catch((error: unknown) => {
      throw formatFailure(file, "CSS", error);
    }),
  };

  const webOut = webPathFor(file);

  outputs[webOut] = await renderWeb(
    file,
    loaded.map((block) => ({
      exportNames: block.exportNames,
      blockName: block.name,
      structure: compileWeb(block.name, block.definition, file),
    })),
    webOut,
  ).catch((error: unknown) => {
    throw formatFailure(file, "web module", error);
  });

  // a web-only package ("blocks": { "native": false }) gets no native module
  if (shipsNative(file)) {
    const native = loaded.map((block) => ({
      exportNames: block.exportNames,
      blockName: block.name,
      block: compileNative(block.name, block.definition, file),
    }));
    const nativeOut = nativePathFor(file);

    outputs[nativeOut] = await renderNative(file, native, nativeOut).catch(
      (error: unknown) => {
        throw formatFailure(file, "native module", error);
      },
    );
  }

  return { report, notes, outputs };
};

/**
 * The text of every file the builder writes for one block file, by path: the CSS (contract 5.2), the web
 * structure module (contract 940) and the native module (5.3) where the package ships one, each formatted by Prettier. The file is run once.
 *
 * @throws BuildError naming the file and the key of whatever is not valid.
 */
export const renderBlockOutputs = async (file: string): Promise<BlockOutputs> =>
  (await compileFile(file)).outputs;

/**
 * The text of the CSS file for one block file: the header, then the rules of each block it exports,
 * formatted by Prettier (contract 5.2).
 *
 * @throws BuildError naming the file and the key of whatever is not valid.
 */
export const renderBlockFile = async (file: string): Promise<string> =>
  (await renderBlockOutputs(file))[cssPathFor(file)] as string;

/** The result of writing the files of one block file. */
export type WriteResult = "written" | "unchanged";

const readIfThere = async (path: string): Promise<string | undefined> =>
  readFile(path, "utf8").catch(() => undefined);

/** Writes the outputs of a block file that differ from what is there, and says whether any was written. */
const writeOutputs = async (outputs: BlockOutputs): Promise<WriteResult> => {
  let result: WriteResult = "unchanged";

  for (const [path, text] of Object.entries(outputs)) {
    if ((await readIfThere(path)) !== text) {
      await writeFile(path, text, "utf8");
      result = "written";
    }
  }

  return result;
};

/**
 * Writes the generated files for a block file, leaving a file alone when it already holds exactly
 * that text, and returns the report of the file's escape-hatch uses (a line per use of `web` and `native`:
 * what a platform lacks, contract 4.5 and 4.6), which is the same whether or not a file was written, and the
 * accessibility findings that did not fail the build (warnings and info, contract 7.4). Only the build command
 * asks for them.
 *
 * @param file The block file.
 * @param strict Fails the build on accessibility warnings too (contract D17).
 * @throws A11yError when an accessibility check fails (an error, or a warning under `strict`).
 */
export const buildBlockFileWithReport = async (
  file: string,
  strict = false,
): Promise<{
  result: WriteResult;
  report: readonly string[];
  notes: readonly string[];
}> => {
  const { outputs, report, notes } = await compileFile(file, {
    report: true,
    strict,
  });

  return { result: await writeOutputs(outputs), report, notes };
};

/** Writes the generated files for a block file, leaving a file alone when it already holds exactly that text; computes no report (the watch and the check never print it). */
export const buildBlockFile = async (file: string): Promise<WriteResult> =>
  writeOutputs((await compileFile(file)).outputs);

/**
 * The accessibility findings of a block file that do not fail the build, as lines (warnings and info, contract
 * 7.4), without compiling or writing anything.
 *
 * @param file The block file.
 * @param strict Fails on warnings too (contract D17).
 * @throws A11yError when an accessibility check fails (an error, or a warning under `strict`).
 */
export const a11yNotes = async (
  file: string,
  strict = false,
): Promise<readonly string[]> =>
  checkBlocks(file, await loadBlocks(file), strict);

/** The files of a block file whose committed text is not what the builder would write now (a missing file is stale). */
export const staleOutputs = async (file: string): Promise<string[]> => {
  const outputs = await renderBlockOutputs(file);
  const current = await Promise.all(Object.keys(outputs).map(readIfThere));

  return Object.keys(outputs).filter(
    (_path, index) => current[index] !== Object.values(outputs)[index],
  );
};

/** Whether the committed files for a block file are what the builder would write now. */
export const isBlockFileCurrent = async (file: string): Promise<boolean> =>
  (await staleOutputs(file)).length === 0;

/** Every file under `root` whose name `matches`, sorted, leaving out the skipped folders (file-filter.ts). */
const walk = async (
  root: string,
  matches: (name: string) => boolean,
): Promise<string[]> => {
  const entries = await readdir(root, { withFileTypes: true });
  const found = await Promise.all(
    entries
      .filter((entry) => !isSkippedName(entry.name))
      .map(async (entry) => {
        const path = join(root, entry.name);
        let files: string[] = [];

        if (entry.isDirectory()) {
          files = await walk(path, matches);
        } else if (matches(entry.name)) {
          files = [path];
        }

        return files;
      }),
  );

  return found.flat().sort();
};

/** `walk` over a folder the caller named: one that is not there is said so, not a bare ENOENT stack trace. */
const walkFolder = async (
  root: string,
  matches: (name: string) => boolean,
): Promise<string[]> => {
  if (
    !(await stat(root).then(
      (found) => found.isDirectory(),
      () => false,
    ))
  ) {
    throw new Error(`${root} is not a folder`);
  }

  return walk(root, matches);
};

/** Every `*.block.ts` under `root`, sorted, skipping dependencies and build output. */
export const findBlockFiles = (root: string): Promise<string[]> =>
  walkFolder(root, isBlockSourceName);

/**
 * The generated files under `root` (`<name>.block.css`, `<name>.block.web.ts`, `<name>.block.native.ts`) that should not be there: no
 * `<name>.block.ts` beside them (a renamed or deleted source), or a native module in a web-only package.
 */
export const findOrphanedOutputs = async (root: string): Promise<string[]> => {
  const files = await walkFolder(
    root,
    (name) =>
      name.endsWith(".block.css") ||
      name.endsWith(".block.web.ts") ||
      name.endsWith(".block.native.ts"),
  );
  const present = await Promise.all(
    files.map((output) =>
      readIfThere(
        output.replace(/\.block\.(css|web\.ts|native\.ts)$/, ".block.ts"),
      ),
    ),
  );

  return files.filter(
    (output, index) =>
      present[index] === undefined ||
      (output.endsWith(".block.native.ts") && !shipsNative(output)),
  );
};
