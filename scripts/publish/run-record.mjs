import { join } from "node:path";
import {
  gitTags,
  runRecord,
  untaggedFromEarlierRun,
} from "./publish-local.mjs";
import { readRecordFile, writeRecordFile } from "./record-file.mjs";

/**
 * The run's record on disk (`.publish/publish-record.json`): what this run
 * (or a resumed one on the same commit) published, so that it is tagged, and
 * what an earlier run on another commit left untagged.
 */

/** The record file, from the repository root. */
export const RECORD_FILE = join(".publish", "publish-record.json");

/** How many characters of a commit id a message shows. */
const SHORT_COMMIT = 12;

/** The record file's path inside a run's checkout. */
const recordPath = (ctx) => join(ctx.root, RECORD_FILE);

/**
 * The record as it stands for this commit, without writing it.
 *
 * @param {{ root: string, names: string[] }} ctx
 * @param {string} head the commit being published
 * @param {{ published?: string[], versions?: Record<string, string> }} [entry]
 */
export const currentRecord = (ctx, head, entry = {}) =>
  runRecord(readRecordFile(recordPath(ctx)), head, entry, new Set(ctx.names));

/**
 * Adds what a run published to the record and writes it.
 *
 * @param {{ root: string, names: string[] }} ctx
 * @param {string} head the commit being published
 * @param {{ published?: string[], versions?: Record<string, string> }} entry
 */
export const recordRun = (ctx, head, entry) => {
  const next = currentRecord(ctx, head, entry);
  writeRecordFile(recordPath(ctx), next);
  return next;
};

/**
 * One line about versions an earlier run on another commit published and never
 * tagged, or undefined. They are not tagged here: a tag at this commit would
 * name the wrong code.
 *
 * @param {{ root: string, names: string[], capture: Function }} ctx
 * @param {string} head the commit being published
 * @returns {string | undefined}
 */
export const earlierRunProblem = (ctx, head) => {
  const left = untaggedFromEarlierRun(
    readRecordFile(recordPath(ctx)),
    head,
    new Set(ctx.names),
    gitTags(ctx.capture),
  );
  return left === undefined
    ? undefined
    : `An earlier run on ${left.head.slice(0, SHORT_COMMIT)} published versions it never tagged: ${left.tags.join(", ")}. Tag each one at that commit (git tag -a <tag> ${left.head}), or delete ${RECORD_FILE} if they are tagged already, then run again.`;
};
