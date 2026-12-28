import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runPublish } from "./publish-run.mjs";
import { parseArgs } from "./publish-local.mjs";

/**
 * `pnpm publish:updated`: publishes every public package version npmjs does
 * not have yet, new packages and updates alike, a batch at a time. Read
 * README.md, "Publishing", before the first run. `--dry-run` prints the
 * batches and the schedule and publishes nothing; `--batch N` makes the
 * batches smaller than 9.
 */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

try {
  await runPublish(parseArgs(process.argv.slice(2)), { root: ROOT });
} catch (error) {
  // One line, never a stack: what stopped the run, and what to do about it.
  const message = error instanceof Error ? error.message : String(error);
  console.error(message.split("\n")[0]);
  process.exitCode = 1;
}
