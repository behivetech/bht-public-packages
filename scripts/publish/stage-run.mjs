import { NO_TOKEN_MESSAGE, findToken } from "./npm-token.mjs";
import {
  integrityOf,
  readManifest,
  readTarball,
  shasumOf,
} from "./pack-folder.mjs";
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

/** What the staged list says about a version staged before this run, set beside the run's own build: the part of the line after the name. */
const compareWithBuild = (ctx, listed, entry) => {
  let verdict = "no packed tarball to compare with; check it by hand";
  if (entry !== undefined) {
    const bytes = readTarball(ctx, entry);
    if (listed.integrity !== undefined) {
      verdict =
        listed.integrity === integrityOf(bytes)
          ? "its integrity is the one of this run's build"
          : `its integrity DIFFERS from this run's build (staged ${listed.integrity}, built ${integrityOf(bytes)})`;
    } else if (listed.shasum !== undefined) {
      verdict =
        listed.shasum === shasumOf(bytes)
          ? "its shasum is the one of this run's build"
          : `its shasum DIFFERS from this run's build (staged ${listed.shasum}, built ${shasumOf(bytes)})`;
    } else {
      verdict = "the staged list gives no integrity; check it by hand";
    }
  }
  return verdict;
};

/**
 * The lines that name every planned version that was staged before this run
 * started, so that a maintainer checks those before approving.
 *
 * @param {object} ctx the run's context
 * @param {{ name: string, integrity?: string, shasum?: string }[]} already from the first survey
 * @param {Map<string, object> | null} packed the manifest's entries, when there is one
 * @returns {string[]} none when nothing was staged before
 */
export const alreadyStagedLines = (ctx, already, packed) =>
  already.length === 0
    ? []
    : [
        "Staged before this run: check these before approving (or reject them):",
        ...already.map(
          (listed) =>
            `  ${ctx.label(listed.name)}: ${compareWithBuild(ctx, listed, packed?.get(listed.name))}`,
        ),
      ];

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
 */
export const describeStaged = (ctx, staged, before) => {
  if (staged.size === 0 && before.length === 0) {
    ctx.log("Done: nothing was left to stage.");
  } else {
    ctx.log(
      staged.size === 0
        ? "Done: this run staged nothing new. No tag was created."
        : `Done: staged ${staged.size} version(s). None is on npm yet, and no tag was created.`,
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
 * tags nothing.
 *
 * @param {object} ctx the run's context
 * @param {string | undefined} token what `takeToken` returned
 * @param {string} head the commit this checkout is on
 */
export const runStaging = async (ctx, token, head) => {
  const found = stageToken(ctx, token);
  const first = await stageSurvey(ctx, found);
  announce(ctx, first, "stage");
  if (ctx.options.dryRun) {
    describeStageDryRun(
      ctx,
      first,
      alreadyStagedLines(ctx, first.alreadyStaged, null),
    );
  } else {
    const packed = readManifest(ctx, head);
    assertPlanPacked(ctx, first, packed);
    const before = alreadyStagedLines(ctx, first.alreadyStaged, packed);
    before.forEach((line) => ctx.log(line));
    const staged =
      first.ordered.length > 0
        ? await stageBatches(ctx, { token: found, head, packed, first })
        : new Map();
    describeStaged(ctx, staged, before);
  }
};
