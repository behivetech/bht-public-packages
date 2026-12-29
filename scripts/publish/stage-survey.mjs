import { configEnv, withTokenFile } from "./publish-session.mjs";
import { IGNORE_PNPMFILE, registryArgument } from "./publish-steps.mjs";
import { survey } from "./publish-survey.mjs";

/**
 * What npm already holds in its staging area, and the survey of a staging
 * run: the versions npmjs lacks, minus the ones already staged. `pnpm stage
 * list --json` has no documented output shape, so the answer is read
 * defensively and an answer that cannot be read stops the run: it is never
 * taken for "nothing is staged".
 */

/** Keys an object answer may keep its list of staged versions under. */
const LIST_KEYS = ["staged", "stages", "versions", "items", "data", "results"];
/** Keys of one entry, in the order they are tried. */
const NAME_KEYS = ["name", "package", "packageName"];
const TIME_KEYS = ["stagedAt", "createdAt", "created", "time"];

const UNREADABLE =
  "The list of staged versions could not be read (`pnpm stage list --json` gave an answer this tool does not know); nothing was staged. Check it by hand and run the command again.";

/** The first string under any of the keys, or undefined. */
const firstString = (entry, keys) =>
  keys.map((key) => entry[key]).find((value) => typeof value === "string");

/** The array an answer holds: the answer itself, or the one list under a known key. */
const entriesOf = (json) => {
  const key = LIST_KEYS.find((candidate) => Array.isArray(json?.[candidate]));
  let entries;
  if (Array.isArray(json)) entries = json;
  else if (key !== undefined) entries = json[key];
  return entries;
};

/** A digest the list may carry for an entry, at the top or under `dist`. */
const digestOf = (entry, key) =>
  firstString(entry, [key]) ??
  (entry.dist !== null && typeof entry.dist === "object"
    ? firstString(entry.dist, [key])
    : undefined);

/** One entry as `{ label, ms, integrity, shasum }`; throws when it names no package and version. */
const readEntry = (entry) => {
  const isObject = entry !== null && typeof entry === "object";
  const name = isObject ? firstString(entry, NAME_KEYS) : undefined;
  if (name === undefined || typeof entry.version !== "string") {
    throw new Error(UNREADABLE);
  }
  const time = Date.parse(firstString(entry, TIME_KEYS) ?? "");
  return {
    label: `${name}@${entry.version}`,
    ms: Number.isNaN(time) ? null : time,
    integrity: digestOf(entry, "integrity"),
    shasum: digestOf(entry, "shasum"),
  };
};

/**
 * Reads the text `pnpm stage list --json` printed.
 *
 * @param {string} text the command's standard output
 * @returns {{ staged: Set<string>, details: Map<string, { integrity?: string, shasum?: string }>, newestMs: number | null, timeUnknown: boolean }} every `name@version` staged with the digests the answer carries, the newest staging time when it gives one, and whether it holds entries yet no readable time
 */
export const parseStageList = (text) => {
  let entries;
  try {
    entries = entriesOf(JSON.parse(text));
  } catch {
    throw new Error(UNREADABLE);
  }
  if (entries === undefined) throw new Error(UNREADABLE);
  const read = entries.map(readEntry);
  const times = read.map(({ ms }) => ms).filter((ms) => ms !== null);
  return {
    staged: new Set(read.map(({ label }) => label)),
    details: new Map(
      read.map(({ label, integrity, shasum }) => [
        label,
        { integrity, shasum },
      ]),
    ),
    newestMs: times.length > 0 ? Math.max(...times) : null,
    timeUnknown: read.length > 0 && times.length === 0,
  };
};

/**
 * Asks npm which versions are staged, with the token in a temporary npmrc
 * that exists only while pnpm runs (never in the arguments or the logs).
 *
 * @param {object} ctx the run's context
 * @param {string} token the npm token
 */
export const listStaged = (ctx, token) => {
  const text = withTokenFile(
    { tmp: ctx.tmp, host: new URL(ctx.registry).host, token },
    (file) =>
      ctx.output(
        "pnpm",
        [
          "stage",
          "list",
          "--json",
          IGNORE_PNPMFILE,
          "--registry",
          registryArgument(ctx),
        ],
        { env: configEnv(file) },
      ),
  );
  return parseStageList(text);
};

/**
 * One registry round of a staging run: what npmjs lacks and nobody has staged
 * yet (dependencies first), the versions of that plan that were staged
 * already, and the newest time of any publish or staging. When the staged
 * list holds entries and none has a readable time, the newest staging is
 * taken as now (`assumedMs`, kept from the first round so the run does not
 * wait again and again): the run then waits the full gap. Without a token (a
 * dry run on a machine that has none) nothing is asked of the staging area and
 * `staged` is null.
 *
 * @param {object} ctx the run's context
 * @param {string | undefined} token the npm token, if there is one
 * @param {{ doneHere?: Set<string>, assumedMs?: number }} [options] `doneHere`: names this run staged already, whatever the list says; `assumedMs`: the time an earlier round assumed
 * @returns {Promise<object>} what `survey` returns, plus `staged` (a set of `name@version`, or null), `alreadyStaged` (`{ name, integrity, shasum }` of the plan's versions that were staged before) and `assumedMs`
 */
export const stageSurvey = async (ctx, token, options = {}) => {
  const { doneHere = new Set(), assumedMs } = options;
  const base = await survey(ctx);
  const listed = token === undefined ? null : listStaged(ctx, token);
  const isListed = (name) => listed?.staged.has(ctx.label(name)) === true;
  const assumed = listed?.timeUnknown ? (assumedMs ?? ctx.now()) : null;
  return {
    ...base,
    ordered: base.ordered.filter(
      (name) => !doneHere.has(name) && !isListed(name),
    ),
    staged: listed?.staged ?? null,
    alreadyStaged: base.ordered
      .filter((name) => !doneHere.has(name) && isListed(name))
      .map((name) => ({ name, ...listed.details.get(ctx.label(name)) })),
    assumedMs: assumed,
    newestPublishMs:
      Math.max(
        base.newestPublishMs ?? 0,
        listed?.newestMs ?? 0,
        assumed ?? 0,
      ) || null,
  };
};
