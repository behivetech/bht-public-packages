import { assertStateUntracked } from "./record-file.mjs";
import {
  assertCheckout,
  assertNoLinkedPackageFiles,
  assertNoProjectConfig,
} from "./checkout-checks.mjs";
import { describePlan, planBatches } from "./publish-batches.mjs";
import { createTags, gitTags, tagsToCreate } from "./publish-local.mjs";
import { publishBatches } from "./publish-loop.mjs";
import { removeStaleSessions, withSession } from "./publish-session.mjs";
import { describeDryRun, installAndBuild } from "./publish-steps.mjs";
import { survey } from "./publish-survey.mjs";
import { restorePrepared } from "./prepare-publish.mjs";
import { findToken, takeToken } from "./npm-token.mjs";
import { makeContext } from "./run-context.mjs";
import { acquireLock } from "./run-lock.mjs";
import { currentRecord, earlierRunProblem } from "./run-record.mjs";

/**
 * One `pnpm publish:updated` run: publishes every public package version npmjs
 * does not have yet, a batch at a time (rules in `publish-batches.mjs` and in
 * README.md, "Publishing"). `publish-updated.mjs` calls it; the tests call it
 * with their own clock and folders.
 */

const NO_TOKEN_MESSAGE =
  "No npmjs token: set NPM_TOKEN, or run `npm login` so ~/.npmrc holds one.";

/** Stops (or, on a dry run, warns) about versions an earlier run on another commit never tagged: before anything is said or done. */
const checkEarlierRun = (ctx, head) => {
  const problem = earlierRunProblem(ctx, head);
  if (problem !== undefined && !ctx.options.dryRun) throw new Error(problem);
  if (problem !== undefined) ctx.log(`Dry run, warning: ${problem}`);
};

/** Tells the plan: how many versions, in which batches, when each starts. */
const announce = (ctx, first) => {
  const plan = planBatches(
    first.ordered,
    ctx.options.batch,
    first.newestPublishMs,
    ctx.now(),
  );
  describePlan(plan, {
    size: ctx.options.batch,
    versionOf: ctx.versionOf,
    isNew: (name) => first.missing.has(name),
  }).forEach((line) => ctx.log(line));
};

/** Installs, builds and publishes everything the first survey found. */
const buildAndPublish = async (ctx, first, token, head, release) => {
  const found = findToken(token, ctx.registry);
  if (!found) throw new Error(NO_TOKEN_MESSAGE);
  await withSession(
    {
      tmp: ctx.tmp,
      onClose: (reason) => {
        try {
          restorePrepared(ctx.root);
        } finally {
          // The lock stays until the final survey and the tags are done; only a signal ends the whole run here.
          if (reason === "signal") release();
        }
      },
    },
    async (session) => {
      installAndBuild(ctx, first.ordered, session.emptyConfig);
      await publishBatches(ctx, { session, token: found, head });
    },
  );
};

/** Tags what this run (and an earlier cut-off one on this commit) published and npm now serves, then says it is done. */
const tagAndFinish = (ctx, head, first, final) => {
  const done = currentRecord(ctx, head);
  createTags(
    tagsToCreate(
      done.published.map((name) => ({ name, version: ctx.versionOf(name) })),
      final.published,
      gitTags(ctx.capture),
    ),
    (command, args) => ctx.run(command, args),
    ctx.log,
  );
  ctx.log(
    first.ordered.length === 0
      ? "Done: nothing was left to publish."
      : "Done: every version is on npm.",
  );
};

/** The run, with the lock held: checks, plan, then a dry run's report or the real publish. */
const runLocked = async (ctx, token, release) => {
  assertNoProjectConfig(ctx.root, ctx.dirs);
  assertNoLinkedPackageFiles(ctx.root, ctx.dirs);
  if (!ctx.options.dryRun) removeStaleSessions(ctx.tmp);
  assertCheckout(ctx);
  const head = ctx.capture("git", ["rev-parse", "HEAD"]);
  checkEarlierRun(ctx, head);
  const first = await survey(ctx);
  announce(ctx, first);
  if (ctx.options.dryRun) {
    describeDryRun(ctx, first, head);
  } else {
    if (first.ordered.length > 0) {
      await buildAndPublish(ctx, first, token, head, release);
    }
    const final = await survey(ctx);
    if (final.ordered.length > 0) {
      throw new Error(
        `Still not on npm: ${final.ordered.map(ctx.label).join(", ")}. Run the command again; it skips what is out.`,
      );
    }
    tagAndFinish(ctx, head, first, final);
  }
};

/**
 * Runs one publish. Throws an Error whose message is the one line to show.
 *
 * @param {{ batch: number, dryRun: boolean }} options from `parseArgs`
 * @param {object} io see `makeContext`
 */
export const runPublish = async (options, io) => {
  const token = takeToken();
  const ctx = makeContext(options, io);
  assertStateUntracked(ctx.root);
  const release = acquireLock(ctx.root);
  try {
    await runLocked(ctx, token, release);
  } finally {
    release();
  }
};
