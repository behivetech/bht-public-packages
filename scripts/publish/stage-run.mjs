import { NO_TOKEN_MESSAGE, findToken } from "./npm-token.mjs";

/**
 * The parts of a staging run (`pnpm publish:updated --stage`) that differ
 * from a publish in what they say and ask for: the token, the dry run's
 * closing lines and the last lines of a real run. The loop is
 * `stage-loop.mjs`, the survey `stage-survey.mjs`.
 */

/** The token a staging run asks the staging area with: required for a real run, and optional for a dry one (a dry run without one cannot tell what is staged already). */
export const stageToken = (ctx, token) => {
  const found = findToken(token, ctx.registry);
  if (found === undefined && !ctx.options.dryRun) {
    throw new Error(NO_TOKEN_MESSAGE);
  }
  return found;
};

/** The dry run's closing lines: what could not be checked, and that nothing was sent. */
export const describeStageDryRun = (ctx, first) => {
  if (first.staged === null) {
    ctx.log(
      "Dry run, warning: no npm token, so the versions that are already staged are not known; the plan lists every version npmjs lacks.",
    );
  }
  ctx.log("Dry run: nothing staged, nothing tagged.");
};

/**
 * The last lines of a real staging run: how many versions went to the
 * staging area, and how a maintainer approves them.
 *
 * @param {object} ctx the run's context
 * @param {Set<string>} staged the names this run staged
 */
export const describeStaged = (ctx, staged) => {
  if (staged.size === 0) {
    ctx.log("Done: nothing was left to stage.");
  } else {
    ctx.log(
      `Done: staged ${staged.size} version(s). None is on npm yet, and no tag was created.`,
    );
    ctx.log(
      "A maintainer approves them: on npmjs.com, the Staged Packages tab (up to 100 versions, one per package, in one confirmation); or run `pnpm stage approve <stage-id>...` with the ids `pnpm stage list` shows.",
    );
  }
};
