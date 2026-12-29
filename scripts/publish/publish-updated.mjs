import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./is-main.mjs";
import { parseArgs } from "./publish-local.mjs";
import { runPublish } from "./publish-run.mjs";

/**
 * `pnpm publish:updated`: publishes every public package version npmjs does
 * not have yet, new packages and updates alike, a batch at a time. Read
 * README.md, "Publishing", before the first run. `--dry-run` prints the
 * batches and the schedule and publishes nothing; `--batch N` makes the
 * batches smaller than 9. Three modes replace the publish, and none combines
 * with another: `--pack` builds and packs each version into a folder (no
 * token); `--stage` sends those tarballs to npm's staging area (a maintainer
 * approves the staged versions later; it installs and builds nothing); `--tags`
 * tags the versions npmjs serves that have no tag.
 */
const here = fileURLToPath(import.meta.url);
const ROOT = resolve(dirname(here), "..", "..");

/**
 * Runs the command: one line on failure, never a stack, saying what stopped
 * the run and what to do about it.
 *
 * @param {string[]} argv the command's arguments
 * @param {object} [io] what `runPublish` takes besides the root (the tests give a registry)
 */
export const main = async (argv, io = {}) => {
  try {
    await runPublish(parseArgs(argv), { root: ROOT, ...io });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message.split("\n")[0]);
    process.exitCode = 1;
  }
};

if (isMain(import.meta.url)) {
  await main(process.argv.slice(2));
}
