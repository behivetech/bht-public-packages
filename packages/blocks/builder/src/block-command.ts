import { resolve } from "node:path";
import {
  a11yNotes,
  buildBlockFileWithReport,
  cssPathFor,
  findBlockFiles,
  findOrphanedOutputs,
  nativePathFor,
  staleOutputs,
  webPathFor,
} from "./build-file.js";
import { nativeExportsProblems } from "./native-exports.js";
import { shipsNative } from "./ships-native.js";
import { watchBlocks } from "./watch.js";

const USAGE = `Usage: block <build|watch|check> [--strict] [folder...]
       block new <name> [folder] [--prefix <Prefix>] [--client]
       block lint [folder...]
       block convert [--dry-run] [--root <ClassName>] <name>.module.scss [<name>.tsx]

  build   write <name>.block.css, <name>.block.web.ts and <name>.block.native.ts beside every <name>.block.ts under the folders, list every use of the web and native escape hatches, and run the accessibility checks (an error fails the build, a warning fails it with --strict)
  watch   build, then rebuild a file whenever it changes
  new     write a new component from the shipped templates: <name>.block.ts, its web renderer and spec and, unless the package is web-only, the React Native renderer and spec, in <folder>/<name>/ (never over a file that exists)
  lint    check the conventions a block and its component follow: the definition written in the defineBlock call, no unused child or variant, className and style only through the spread props, the styles prop passed on, no stylesheet beside a block (settings: "blocks"."lint" in the root package.json)
  check   fail when a committed .block.css, .block.web.ts or .block.native.ts differs from what build would write, or has no .block.ts beside it (and with --strict, on an accessibility warning), or a package with .native.tsx renderers whose exports["."] does not list "react-native" first with its types and default

Folders default to the current one; run it from the repo root (pnpm block:build does).`;

const wroteLine = (file: string): string =>
  shipsNative(file)
    ? `wrote ${cssPathFor(file)}, ${webPathFor(file)} and ${nativePathFor(file)}`
    : `wrote ${cssPathFor(file)} and ${webPathFor(file)}`;

const message = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const roots = (args: readonly string[], cwd: string): string[] =>
  (args.length ? args : ["."]).map((path) => resolve(cwd, path));

const filesUnder = async (folders: readonly string[]): Promise<string[]> =>
  (await Promise.all(folders.map(findBlockFiles))).flat();

/** Runs `step` on every file, reports each failure by name, and returns how many failed. */
const eachFile = async (
  files: readonly string[],
  step: (file: string) => Promise<string | undefined>,
): Promise<number> => {
  const outcomes = await Promise.all(
    files.map(async (file) => {
      let failed = false;

      try {
        const line = await step(file);

        if (line) {
          console.log(line);
        }
      } catch (error) {
        console.error(message(error));
        failed = true;
      }

      return failed;
    }),
  );

  return outcomes.filter(Boolean).length;
};

const build = async (
  folders: readonly string[],
  strict: boolean,
): Promise<number> => {
  const files = await filesUnder(folders);
  const reported: string[] = [];
  const noted: string[] = [];
  const failures = await eachFile(files, async (file) => {
    const { result, report, notes } = await buildBlockFileWithReport(
      file,
      strict,
    );

    reported.push(...report);
    noted.push(...notes);

    return result === "written" ? wroteLine(file) : undefined;
  });

  if (reported.length > 0) {
    console.log(
      `escape hatches in use (web is skipped on native, native on the web):\n${[...reported].sort().join("\n")}`,
    );
  }
  if (noted.length > 0) {
    console.log(
      `accessibility, not failing the build (warnings fail it with --strict):\n${[...noted].sort().join("\n")}`,
    );
  }
  console.log(`${files.length} block file(s), ${failures} failed`);

  return failures ? 1 : 0;
};

const check = async (
  folders: readonly string[],
  strict: boolean,
): Promise<number> => {
  const files = await filesUnder(folders);
  const failures = await eachFile(files, async (file) => {
    // the accessibility checks fail on warnings too under --strict (errors always fail, in staleOutputs)
    await a11yNotes(file, strict);
    const stale = await staleOutputs(file);

    if (stale.length > 0) {
      throw new Error(
        `${file}: ${stale.join(", ")} ${stale.length > 1 ? "are" : "is"} not what the builder writes: rebuild it with: block build`,
      );
    }

    return undefined;
  });

  const orphans = (await Promise.all(folders.map(findOrphanedOutputs))).flat();
  const orphaned = await eachFile(orphans, async (output) => {
    throw new Error(
      `${output}: there is no .block.ts beside it (renamed or deleted?), or its package is web-only ("blocks": { "native": false }): delete the file or restore the source`,
    );
  });

  const exportsProblems = nativeExportsProblems(files);

  exportsProblems.forEach((problem) => console.error(problem));

  console.log(
    `${files.length} block file(s) checked, ${failures} out of date, ${orphaned} without a source, ${exportsProblems.length} package(s) whose exports hide the native build`,
  );

  return failures + orphaned + exportsProblems.length ? 1 : 0;
};

const watch = async (
  folders: readonly string[],
  strict: boolean,
): Promise<number> => {
  if (strict) {
    console.error(
      "--strict is for build and check: watch lists no warnings, so there is nothing for it to fail on",
    );

    return 2;
  }
  const watcher = watchBlocks(folders, {
    built: (file, result) =>
      result === "written" && console.log(wroteLine(file)),
    failed: (_file, error) => console.error(message(error)),
  });

  await watcher.ready;
  console.log("watching for changes (Ctrl+C to stop)");
  await new Promise<void>((done) => {
    process.once("SIGINT", () => {
      watcher.close();
      done();
    });
  });

  return 0;
};

const COMMANDS: Record<
  string,
  (folders: readonly string[], strict: boolean) => Promise<number>
> = {
  build,
  watch,
  check,
};

/** Runs `block` with its arguments in `cwd` (what `cli.ts` does with the command line); returns the exit code. */
export const runBlock = async (
  argv: readonly string[],
  cwd: string,
): Promise<number> => {
  const [command = "", ...given] = argv;
  const strict = given.includes("--strict");
  const args = given.filter((argument) => argument !== "--strict");
  const run = Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : undefined;
  let code = 2;

  if (command === "lint") {
    // loaded here only: it pulls in typescript, which build, check and watch do not need
    const { runLint } = await import("./lint/command.js");

    code = runLint(args, cwd);
  } else if (command === "new") {
    // loaded here only: the other commands need no templates
    const { runNew } = await import("./new/command.js");

    code = runNew(given, cwd);
  } else if (command === "convert") {
    // loaded here only: it pulls in sass, postcss and typescript, which build, check and watch do not need
    const { runConvert } = await import("./convert/command.js");

    code = await runConvert(given, cwd);
  } else if (run) {
    code = await run(roots(args, cwd), strict);
  } else {
    console.error(USAGE);
  }

  return code;
};
