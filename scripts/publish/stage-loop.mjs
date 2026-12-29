import { assertStillCleanAt } from "./checkout-checks.mjs";
import { waitSeconds } from "./publish-batches.mjs";
import { newestPublishOf, waitOutGap } from "./publish-loop.mjs";
import { assertBuilt, stageOne } from "./publish-steps.mjs";
import { stageSurvey } from "./stage-survey.mjs";

/**
 * Stages, batch after batch, until nothing is left to stage. The batches and
 * the gap are the ones of a real publish (npmjs may count a staging against
 * its publish limit, so the pace is kept). Nothing waits for npm to serve a
 * version, because a staged version is not served until a maintainer approves
 * it, and nothing is tagged or recorded: the versions are not out yet.
 */

/** Stages the next batch, one package at a time, each after a fresh look at the checkout. */
const stageBatch = async (ctx, run, loop) => {
  for (const name of loop.state.ordered.slice(0, ctx.options.batch)) {
    assertStillCleanAt(ctx, run.head);
    assertBuilt(ctx, name);
    stageOne(ctx, run.session, run.token, name);
    loop.lastPublishMs = ctx.now();
    loop.doneHere.add(name);
  }
};

/** One pass of the loop: wait out the gap, or stage a batch; then ask again. */
const nextStep = async (ctx, run, loop) => {
  const wait = waitSeconds(newestPublishOf(loop), ctx.now());
  if (wait > 0) await waitOutGap(ctx, loop.state, wait);
  else await stageBatch(ctx, run, loop);
  loop.state = await stageSurvey(ctx, run.token, loop.doneHere);
};

/**
 * Stages until every version npmjs lacks is staged.
 *
 * @param {object} ctx the run's context
 * @param {{ session: object, token: string, head: string }} run the session, the token and the commit being staged
 * @returns {Promise<Set<string>>} the names this run staged
 */
export const stageBatches = async (ctx, run) => {
  const doneHere = new Set();
  const loop = {
    state: await stageSurvey(ctx, run.token, doneHere),
    lastPublishMs: null,
    doneHere,
  };
  while (loop.state.ordered.length > 0) {
    await nextStep(ctx, run, loop);
  }
  return doneHere;
};
