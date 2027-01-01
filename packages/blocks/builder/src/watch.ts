import { watch, type FSWatcher } from "node:fs";
import { basename, dirname, relative, resolve, sep } from "node:path";
import { forgetBlockNames } from "./a11y-options.js";
import { buildBlockFile, findBlockFiles } from "./build-file.js";
import { isBlockSourcePath, isSkippedName } from "./file-filter.js";

const DEBOUNCE_MS = 50;

/** What `watchBlocks` tells its caller: one line per rebuilt file, and one per failure. */
export interface WatchReporter {
  readonly built: (file: string, result: "written" | "unchanged") => void;
  readonly failed: (file: string, error: unknown) => void;
}

/** A running watch: `close` stops it. */
export interface BlockWatcher {
  readonly close: () => void;
  /** Resolves once the first build of every file has finished. */
  readonly ready: Promise<void>;
}

const buildAndReport = async (
  file: string,
  report: WatchReporter,
): Promise<void> => {
  try {
    report.built(file, await buildBlockFile(file));
  } catch (error) {
    report.failed(file, error);
  }
};

/**
 * Builds every block file under `roots`, then rebuilds a file whenever it changes, without restarting:
 * each rebuild runs the file afresh. A failure is reported and the watch goes on, so a half-typed edit
 * does not end it.
 *
 * @param roots Folders searched for `*.block.ts` files.
 * @param report Told about each build and each failure.
 */
export const watchBlocks = (
  roots: readonly string[],
  report: WatchReporter,
): BlockWatcher => {
  const timers = new Map<string, NodeJS.Timeout>();
  let closed = false;
  // One build of a file at a time: each reads the file when it starts, so the last one started has the
  // newest text and an older build that finishes late cannot overwrite it.
  const chains = new Map<string, Promise<void>>();
  const rebuild = (file: string, again: WatchReporter): Promise<void> => {
    // a rescan that outlives `close` builds nothing more
    const next = (chains.get(file) ?? Promise.resolve()).then(() =>
      closed ? undefined : buildAndReport(file, again),
    );

    chains.set(file, next);

    return next;
  };
  const watchers: FSWatcher[] = roots.map((root) =>
    watch(resolve(root), { recursive: true }, (_event, name) => {
      const file = name ? resolve(root, name.toString()) : "";

      const manifest =
        basename(file) === "package.json" &&
        !relative(resolve(root), file).split(sep).some(isSkippedName);

      if (isBlockSourcePath(resolve(root), file) || manifest) {
        clearTimeout(timers.get(file));
        timers.set(
          file,
          setTimeout(() => {
            timers.delete(file);
            // a block may have been added, renamed or deleted: the accessibility options read the package again
            forgetBlockNames();
            // a package.json holds the `blocks` settings (native, layer): rebuild the package's blocks
            // the folder may be gone by the time it is read: that is reported, not left unhandled
            void (manifest
              ? findBlockFiles(dirname(file))
                  .then((files) =>
                    Promise.all(files.map((block) => rebuild(block, report))),
                  )
                  .catch((error: unknown) => report.failed(file, error))
              : rebuild(file, report));
          }, DEBOUNCE_MS),
        );
      }
    }),
  );
  const ready = Promise.all(roots.map(findBlockFiles))
    .then((lists) =>
      Promise.all(lists.flat().map((file) => rebuild(file, report))),
    )
    .then(() => undefined);

  return {
    ready,
    close: () => {
      closed = true;
      watchers.forEach((watcher) => watcher.close());
      timers.forEach((timer) => clearTimeout(timer));
    },
  };
};
