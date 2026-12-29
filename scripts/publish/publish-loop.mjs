import { survey } from "./publish-survey.mjs";
import { formatDuration, waitSeconds } from "./publish-batches.mjs";
import { assertStillCleanAt } from "./checkout-checks.mjs";
import { waitUntilServed } from "./npm-registry.mjs";
import { assertBuilt, publishOne } from "./publish-steps.mjs";
import { currentRecord, recordRun } from "./run-record.mjs";

/**
 * Publishes, batch after batch, until the registry has everything. The
 * registry is asked again before each batch, and the checkout is asked again
 * before each package.
 */

const MS_PER_SECOND = 1000;

/** The newest publish to count: the registry's, or this run's own last one (the registry's can lag behind its cache). */
export const newestPublishOf = (loop) =>
  Math.max(loop.state.newestPublishMs ?? 0, loop.lastPublishMs ?? 0) || null;

/** Waits out the gap since the newest publish. */
export const waitOutGap = async (ctx, state, seconds) => {
  const at = new Date(ctx.now() + seconds * MS_PER_SECOND).toLocaleTimeString();
  ctx.log(
    `${state.ordered.length} left. Next batch starts at ${at} (in ${formatDuration(seconds)}).`,
  );
  await ctx.sleep(seconds * MS_PER_SECOND);
};

/** What an earlier, cut-off run published and npm does not serve yet: npm refuses a second publish of a version, so it is waited for. */
const unservedNames = (ctx, run, state) => {
  const recorded = new Set(currentRecord(ctx, run.head).published);
  return state.ordered.filter((name) => recorded.has(name));
};

/** Waits until npm serves each of these versions. */
const waitForServed = async (ctx, names) => {
  for (const name of names) {
    ctx.log(`Waiting for npm to serve ${ctx.label(name)}.`);
    await waitUntilServed(ctx.registry, name, ctx.versionOf(name), ctx.served);
  }
};

/** Publishes the next batch, one package at a time, each after a fresh look at the checkout. */
const publishBatch = async (ctx, run, loop) => {
  for (const name of loop.state.ordered.slice(0, ctx.options.batch)) {
    assertStillCleanAt(ctx, run.head);
    assertBuilt(ctx, name);
    publishOne(ctx, run.session, run.token, name);
    loop.lastPublishMs = ctx.now();
    recordRun(ctx, run.head, {
      published: [name],
      versions: { [name]: ctx.versionOf(name) },
    });
    await waitForServed(ctx, [name]);
  }
};

/** One pass of the loop: wait out the gap, or wait for an earlier run's versions, or publish a batch; then ask the registry again. */
const nextStep = async (ctx, run, loop) => {
  const wait = waitSeconds(newestPublishOf(loop), ctx.now());
  if (wait > 0) {
    await waitOutGap(ctx, loop.state, wait);
  } else {
    const unserved = unservedNames(ctx, run, loop.state);
    if (unserved.length > 0) await waitForServed(ctx, unserved);
    else await publishBatch(ctx, run, loop);
  }
  loop.state = await survey(ctx);
};

/**
 * Publishes until the registry has every version.
 *
 * @param {object} ctx the run's context
 * @param {{ session: object, token: string, head: string }} run the session, the token and the commit being published
 */
export const publishBatches = async (ctx, run) => {
  const loop = { state: await survey(ctx), lastPublishMs: null };
  while (loop.state.ordered.length > 0) {
    await nextStep(ctx, run, loop);
  }
};
