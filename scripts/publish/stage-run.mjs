import { NO_TOKEN_MESSAGE, findToken } from "./npm-token.mjs";
import {
  integrityOf,
  readManifest,
  readTarball,
  shasumOf,
} from "./pack-folder.mjs";
import { withSession } from "./publish-session.mjs";
import { announce } from "./publish-steps.mjs";
import { stageBatches } from "./stage-loop.mjs";
import { stageSurvey } from "./stage-survey.mjs";

/**
 * A staging run (`pnpm publish:updated --stage`): the token, the plan, the
 * check of the pack folder, and what the run says about what it staged and
 * about what was staged before it. The loop is `stage-loop.mjs`, the survey
 * `stage-survey.mjs`.
 */

/** The token a staging run asks the staging area with: required for a real run, and optional for a dry one (a dry run without one cannot tell what is staged already). */
export const stageToken = (ctx, token) => {
  const found = findToken(token, ctx.registry);
  if (found === undefined && !ctx.options.dryRun) {
    throw new Error(NO_TOKEN_MESSAGE);
  }
  return found;
};

/** What the staged list says about a version staged before this run, set beside the run's own build: whether the build vouches for it, and the part of the line after the name. */
const compareWithBuild = (ctx, listed, entry) => {
  if (entry === undefined) {
    return {
      vouched: false,
      text: "no packed tarball to compare with; check it by hand",
    };
  }
  const bytes = readTarball(ctx, entry);
  if (listed.integrity !== undefined) {
    const same = listed.integrity === integrityOf(bytes);
    return {
      vouched: same,
      text: same
        ? "its integrity is the one of this run's build"
        : `its integrity DIFFERS from this run's build (staged ${listed.integrity}, built ${integrityOf(bytes)})`,
    };
  }
  if (listed.shasum !== undefined) {
    const same = listed.shasum === shasumOf(bytes);
    return {
      vouched: same,
      text: same
        ? "its shasum is the one of this run's build"
        : `its shasum DIFFERS from this run's build (staged ${listed.shasum}, built ${shasumOf(bytes)})`,
    };
  }
  return {
    vouched: false,
    text: "the staged list gives no integrity; check it by hand",
  };
};

/**
 * Sets every planned version that was staged before this run started beside
 * this run's build, so that a maintainer checks those before approving.
 *
 * @param {object} ctx the run's context
 * @param {{ name: string, integrity?: string, shasum?: string }[]} already from the first survey
 * @param {Map<string, object> | null} packed the manifest's entries, when there is one
 * @returns {{ lines: string[], unvouched: string[] }} the lines (none when nothing was staged before) and the labels of the versions this run's build cannot vouch for
 */
export const alreadyStagedReport = (ctx, already, packed) => {
  const compared = already.map((listed) => ({
    label: ctx.label(listed.name),
    ...compareWithBuild(ctx, listed, packed?.get(listed.name)),
  }));
  return {
    lines:
      compared.length === 0
        ? []
        : [
            "Staged before this run: check these before approving (or reject them):",
            ...compared.map(({ label, text }) => `  ${label}: ${text}`),
          ],
    unvouched: compared.filter((item) => !item.vouched).map((i) => i.label),
  };
};

/** The dry run's closing lines: what could not be checked, and that nothing was sent. */
const describeStageDryRun = (ctx, first, lines) => {
  if (first.staged === null) {
    ctx.log(
      "Dry run, warning: no npm token, so the versions that are already staged are not known; the plan lists every version npmjs lacks.",
    );
  }
  lines.forEach((line) => ctx.log(line));
  ctx.log("Dry run: nothing staged, nothing tagged.");
};

/**
 * The last lines of a real staging run: what it staged, with each integrity,
 * what was staged before it, and how a maintainer approves.
 *
 * @param {object} ctx the run's context
 * @param {Map<string, string>} staged name to integrity of what this run staged
 * @param {string[]} before the lines about versions staged before this run
 * @param {boolean} failing true when a version staged before cannot be vouched for: the run then ends as failed, so no line says "Done"
 */
export const describeStaged = (ctx, staged, before, failing) => {
  if (staged.size === 0 && before.length === 0) {
    ctx.log("Done: nothing was left to stage.");
  } else {
    const verb = failing ? "Not done" : "Done";
    ctx.log(
      staged.size === 0
        ? `${verb}: this run staged nothing new. No tag was created.`
        : `${verb}: staged ${staged.size} version(s). None is on npm yet, and no tag was created.`,
    );
    staged.forEach((integrity, name) =>
      ctx.log(`  staged by this run: ${ctx.label(name)} ${integrity}`),
    );
    before.forEach((line) => ctx.log(line));
    ctx.log(
      "A maintainer approves them: on npmjs.com, the Staged Packages tab (up to 100 versions, one per package, in one confirmation); or run `pnpm stage approve <stage-id>...` with the ids `pnpm stage list` shows. Compare each staged version with the lines above first.",
    );
  }
};

/** Stops unless the manifest has a tarball for every version the plan stages. */
const assertPlanPacked = (ctx, first, packed) => {
  const missing = first.ordered.filter((name) => !packed.has(name));
  if (missing.length > 0) {
    throw new Error(
      `Not in the pack manifest: ${missing.map(ctx.label).join(", ")}; nothing was staged. Pack again.`,
    );
  }
};

/**
 * A staging run: the plan leaves out what is staged already, and says which
 * versions those are; a dry run stops there. A real run checks the pack
 * folder, stages the tarballs (no install, no build, no package script) and
 * tags nothing. A version that was staged before the run and that this run's
 * build cannot vouch for makes the run end as failed, after the rest is
 * staged and the report is printed.
 *
 * @param {object} ctx the run's context
 * @param {string | undefined} token what `takeToken` returned
 * @param {string} head the commit this checkout is on
 * @param {() => void} release releases the run's lock
 */
export const runStaging = async (ctx, token, head, release) => {
  const found = stageToken(ctx, token);
  const first = await stageSurvey(ctx, found);
  announce(ctx, first, "stage");
  if (ctx.options.dryRun) {
    describeStageDryRun(
      ctx,
      first,
      alreadyStagedReport(ctx, first.alreadyStaged, null).lines,
    );
    return;
  }
  const packed = readManifest(ctx, head);
  assertPlanPacked(ctx, first, packed);
  const { lines: before, unvouched } = alreadyStagedReport(
    ctx,
    first.alreadyStaged,
    packed,
  );
  before.forEach((line) => ctx.log(line));
  const { staged, late } =
    first.ordered.length > 0
      ? await withSession(
          {
            tmp: ctx.tmp,
            onClose: (reason) => {
              if (reason === "signal") release();
            },
          },
          () => stageBatches(ctx, { token: found, head, packed, first }),
        )
      : { staged: new Map(), late: new Set() };
  const lateLabels = [...late].map(ctx.label);
  if (lateLabels.length > 0) {
    before.push(
      "Staged by someone else while this run was staging: check these before approving (or reject them):",
      ...lateLabels.map((label) => `  ${label}`),
    );
  }
  const unchecked = [...unvouched, ...lateLabels];
  describeStaged(ctx, staged, before, unchecked.length > 0);
  if (unchecked.length > 0) {
    throw new Error(
      `Check or reject before approving: ${unchecked.join(", ")} (staged by someone else, not vouched for by this run's build).`,
    );
  }
};
