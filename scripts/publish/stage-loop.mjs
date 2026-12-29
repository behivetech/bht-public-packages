import { assertStillCleanAt } from "./checkout-checks.mjs";
import { verifiedTarball } from "./pack-folder.mjs";
import { waitSeconds } from "./publish-batches.mjs";
import { newestPublishOf, waitOutGap } from "./publish-loop.mjs";
import {
  configEnv,
  withStagedFile,
  withTokenFile,
} from "./publish-session.mjs";
import { sendFlags } from "./publish-steps.mjs";
import { stageSurvey } from "./stage-survey.mjs";
import { assertTarballManifest } from "./tarball-check.mjs";

/**
 * Stages, batch after batch, until nothing is left to stage. The batches and
 * the gap are the ones of a real publish (npmjs may count a staging against
 * its publish limit, so the pace is kept). It stages tarballs the pack step
 * made: it installs nothing, builds nothing and runs no package script. Each
 * tarball's integrity is checked against the manifest just before it goes, and
 * so are the name, version and publishConfig inside it; the bytes checked are
 * written to a temporary file of their own and that file is what is staged.
 * Nothing waits for npm to serve a version, because a staged version is not
 * served until a maintainer approves it, and nothing is tagged or recorded.
 */

/** The `pnpm stage publish` call for one tarball: the token exists only in a temporary npmrc while pnpm runs. */
const stageCommand = (ctx, token, tarball) =>
  withTokenFile(
    { tmp: ctx.tmp, host: new URL(ctx.registry).host, token },
    (file) =>
      ctx.run("pnpm", ["stage", "publish", tarball, ...sendFlags(ctx)], {
        env: configEnv(file),
      }),
  );

/** Stages the next batch, one tarball at a time, each after a fresh look at the checkout and at the tarball. */
const stageBatch = (ctx, run, loop) => {
  for (const name of loop.state.ordered.slice(0, ctx.options.batch)) {
    const entry = run.packed.get(name);
    if (entry === undefined) {
      throw new Error(
        `${ctx.label(name)} is not in the pack manifest; nothing more was staged. Pack again.`,
      );
    }
    assertStillCleanAt(ctx, run.head);
    const bytes = verifiedTarball(ctx, entry);
    assertTarballManifest(ctx, entry, bytes);
    ctx.log(`Staging ${ctx.label(name)} ${entry.integrity}`);
    withStagedFile({ tmp: ctx.tmp, name: entry.file, bytes }, (tarball) =>
      stageCommand(ctx, run.token, tarball),
    );
    loop.lastPublishMs = ctx.now();
    loop.staged.set(name, entry.integrity);
  }
};

/** One pass of the loop: wait out the gap, or stage a batch; then ask again. */
const nextStep = async (ctx, run, loop) => {
  const wait = waitSeconds(newestPublishOf(loop), ctx.now());
  if (wait > 0) await waitOutGap(ctx, loop.state, wait);
  else stageBatch(ctx, run, loop);
  loop.state = await stageSurvey(ctx, run.token, {
    doneHere: new Set(loop.staged.keys()),
    assumedMs: loop.state.assumedMs ?? undefined,
  });
  const known = new Set(run.first.alreadyStaged.map((item) => item.name));
  loop.state.alreadyStaged
    .filter((item) => !known.has(item.name))
    .forEach((item) => loop.late.add(item.name));
};

/**
 * Stages until every version npmjs lacks is staged.
 *
 * @param {object} ctx the run's context
 * @param {{ token: string, head: string, packed: Map<string, object>, first: object }} run the token, the commit, the manifest's entries and the survey the run started from
 * @returns {Promise<{ staged: Map<string, string>, late: Set<string> }>} what this run staged (name to integrity), and the names a later look found staged that neither the first look nor this run had (someone else staged them meanwhile)
 */
export const stageBatches = async (ctx, run) => {
  const loop = {
    state: run.first,
    lastPublishMs: null,
    staged: new Map(),
    late: new Set(),
  };
  while (loop.state.ordered.length > 0) {
    await nextStep(ctx, run, loop);
  }
  return { staged: loop.staged, late: loop.late };
};
