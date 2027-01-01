import { existsSync, readFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { writeFile } from "node:fs/promises";
import { basename, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Exception } from "sass";
import { A11yError } from "../a11y-finding.js";
import { a11yNotes, buildBlockFile } from "../build-file.js";
import {
  dropFromFiles,
  dropJsFromIndex,
  exportedAt,
  linkBlocksCore,
  prepareManifest,
  updatePackageJson,
} from "./package-json.js";
import { installCommand } from "./package-range.js";
import {
  CODE_FILE,
  packageFolderOf,
  referencesTo,
  sourcesIn,
} from "./references.js";
import { convertStylesheet, type Conversion, type Note } from "./convert.js";
import { CONVERT_PACKAGE_NAMES } from "../constants.js";

export const CONVERT_USAGE = `Usage: block convert [--dry-run] [--root <ClassName>] <name>.module.scss [<name>.tsx]

  Writes <name>.block.ts from the stylesheet and rewrites the component (default <name>.tsx beside it) to call
  useBlock and spread the props. Lists what it moved into web and what it could not convert, with the line; a
  rule with no block form stays in the stylesheet, and then the component is left alone. Writes nothing with
  --dry-run (the block file is printed). A whole conversion deletes the stylesheet (block lint fails while one sits
  beside a block), after it finds no import of it left in the package; otherwise it stays.

  Exit code: 0 converted whole and the stylesheet deleted; 1 the block exists already or does not build (accessibility errors included);
  2 usage; 3 the block is written but rules stay in the stylesheet, the component was not rewritten or something
  still imports the stylesheet, so it stays.`;

const LEVELS: Record<Note["level"], string> = {
  left: "left in the stylesheet",
  web: "written in web",
  info: "note",
};

const flag = (args: readonly string[], name: string): string | undefined => {
  const at = args.indexOf(name);

  return at === -1 ? undefined : args[at + 1];
};

/**
 * Builds the block that was just written the way `block build` does (the CSS and the native module beside it),
 * so a definition the builder refuses, or an accessibility error, is said now and the component is not rewritten.
 *
 * @returns Whether the block built.
 */
const buildWritten = async (blockPath: string): Promise<boolean> => {
  let built = false;

  try {
    await buildBlockFile(blockPath);
    (await a11yNotes(blockPath)).forEach((line) =>
      console.log(`accessibility: ${line}`),
    );
    built = true;
  } catch (error) {
    console.error(
      error instanceof A11yError
        ? `accessibility, fails block build until fixed:\n${error.message}`
        : `the block does not build: ${(error as Error).message}`,
    );
  }

  return built;
};

/** The component rewritten and its package updated, after the block built. */
const writeComponent = async (
  result: Conversion,
  cwd: string,
): Promise<void> => {
  if (!result.componentPath || !result.componentText) {
    return;
  }
  await writeFile(result.componentPath, result.componentText, "utf8");
  console.log(`rewrote ${relative(cwd, result.componentPath)}`);
  // every source file of the package, so `get-class-name` leaves the dependencies in any layout (`src/badge/badge.tsx`)
  const folder = packageFolderOf(result.componentPath);
  const sources = sourcesIn(folder)
    .filter((file) => CODE_FILE.test(file))
    .map((file) => readFileSync(file, "utf8"));
  const changed = await updatePackageJson(folder, sources);

  if (changed) {
    console.log(changed);
  }
};

const printReport = (result: Conversion, cwd: string, code: number): void => {
  result.notes.forEach((note) =>
    console.log(
      `${relative(cwd, note.file)}:${note.line}: ${LEVELS[note.level]}: ${note.message}`,
    ),
  );
  console.log(
    `${result.left} rule(s) left in the stylesheet, ${result.notes.filter((n) => n.level === "web").length} written in web${code === 3 ? "; the stylesheet stays beside the block, so `block lint` fails until it is dealt with (exit 3)" : ""}`,
  );
};

/**
 * Deletes the converted stylesheet when nothing still names it (an import left behind would point at a file
 * that is gone) and the package does not export it, after taking it out of `files`.
 *
 * @returns 0 when it is deleted, 3 when it stays because something still names it or the package exports it.
 */
const removeStylesheet = async (
  stylesheet: string,
  cwd: string,
): Promise<number> => {
  const name = basename(stylesheet);
  const folder = packageFolderOf(stylesheet);
  const left = referencesTo(stylesheet);
  const exported = exportedAt(folder, name);

  left.forEach(({ file, line }) =>
    console.log(
      `${relative(cwd, file)}:${line}: left: still names ${name}; change it, then delete the stylesheet`,
    ),
  );
  if (exported !== undefined) {
    console.log(
      `${relative(cwd, join(folder, "package.json"))}:${exported}: left: exports ${name}, so other packages may use it; stop exporting it, then delete the stylesheet`,
    );
  }
  if (left.length === 0 && exported === undefined) {
    if (await dropFromFiles(folder, name)) {
      console.log(`removed ${name} from files in package.json`);
    }
    await rm(stylesheet);
    console.log(`deleted ${relative(cwd, stylesheet)}`);
  }

  return left.length === 0 && exported === undefined ? 0 : 3;
};

/**
 * Gets the package ready to build the block, so no manual step comes first: the dependency and the other
 * fields the generator writes, and the workspace's blocks.core made resolvable when the install has not
 * linked it yet.
 */
const prepare = async (
  stylesheet: string,
  cwd: string,
  base: string,
): Promise<void> => {
  const folder = packageFolderOf(stylesheet);
  const changed = await prepareManifest(folder, base);

  if (changed) {
    console.log(changed);
  }
  if (await dropJsFromIndex(folder, base)) {
    console.log(`index.ts: the re-exports of ./${base} no longer end in .js`);
  }
  if (await linkBlocksCore(folder)) {
    console.log(
      `linked ${CONVERT_PACKAGE_NAMES.blocksCore} into ${relative(cwd, join(folder, "node_modules"))} for the build (${installCommand(folder)} does the same)`,
    );
  }
};

/** Writes the block, builds it, and rewrites the component when it builds: the exit code says how far it got (see the usage). */
const write = async (
  result: Conversion,
  stylesheet: string,
  cwd: string,
): Promise<number> => {
  await writeFile(result.blockPath, result.blockText, "utf8");
  console.log(`wrote ${relative(cwd, result.blockPath)}`);
  await prepare(
    stylesheet,
    cwd,
    basename(stylesheet).replace(/\.module\.scss$/, ""),
  );
  if (!(await buildWritten(result.blockPath))) {
    if (result.componentText) {
      console.log(
        `${relative(cwd, result.componentPath ?? "")} is not rewritten: fix the block, then rewrite the component by hand`,
      );
    }

    return 1;
  }
  await writeComponent(result, cwd);
  const unfinished =
    result.left > 0 ||
    (result.componentPath !== undefined && !result.componentText);

  if (unfinished) {
    return 3;
  }

  return removeStylesheet(stylesheet, cwd);
};

/** A Sass error as `file:line: message`, and any other error as its message: no stack trace. */
const sassLine = (error: unknown, cwd: string): string => {
  let line = error instanceof Error ? error.message : String(error);

  if (error instanceof Exception) {
    const { span, sassMessage } = error;
    const where = span.url
      ? `${relative(cwd, fileURLToPath(span.url))}:${span.start.line + 1}`
      : "stylesheet";

    line = `${where}: sass: ${sassMessage}`;
  }

  return line;
};

const blockPathOf = (stylesheet: string): string =>
  stylesheet.replace(/\.module\.scss$/, ".block.ts");

/** Runs `block convert`; returns the exit code. */
export const runConvert = async (
  args: readonly string[],
  cwd: string,
): Promise<number> => {
  const files = args.filter(
    (arg, index) => !arg.startsWith("--") && args[index - 1] !== "--root",
  );
  const [stylesheet, component] = files.map((file) => resolve(cwd, file));
  const dry = args.includes("--dry-run");
  let code = 0;

  if (!stylesheet?.endsWith(".module.scss")) {
    console.error(CONVERT_USAGE);
    code = 2;
  } else if (!dry && existsSync(blockPathOf(stylesheet))) {
    console.error(
      `${relative(cwd, blockPathOf(stylesheet))} exists: delete it first, or use --dry-run to see the conversion`,
    );
    code = 1;
  } else {
    try {
      const result = await convertStylesheet({
        stylesheet,
        component,
        rootClass: flag(args, "--root"),
        repoRoot: cwd,
      });

      if (dry) {
        console.log(result.blockText);
      } else {
        code = await write(result, stylesheet, cwd);
      }
      printReport(result, cwd, code);
    } catch (error) {
      console.error(sassLine(error, cwd));
      code = 1;
    }
  }

  return code;
};
