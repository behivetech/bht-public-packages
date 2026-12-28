import { execFileSync } from "node:child_process";

/**
 * Which versions npm accepted but does not list yet, read from the release
 * tags a publish run leaves: `publish-updated.mjs` holds those back, so it
 * never publishes a version a maintainer's earlier run already sent, nor
 * inside the gap after it.
 */

/**
 * How long a version npm accepted may stay unlisted before a run counts it as
 * not published again. npm has listed a version up to ten
 * minutes after accepting it; past an hour something else is wrong, and a
 * second publish attempt then says so.
 */
export const ACCEPTED_GRACE_SECONDS = 3600;

/** How far ahead of this machine's clock a tag's time may be and still count. */
export const CLOCK_SKEW_SECONDS = 60;

/** The tag of a package version, in the changesets action's format. */
export const versionTag = (name, version) => `${name}@${version}`;

/**
 * What `git for-each-ref` says about each tag: whether it is an annotated
 * tag, when it was made (the tagger's date), and the object it points at. A
 * line of another shape is skipped.
 *
 * @param {(command: string, args: string[]) => string} capture
 * @returns {Map<string, { annotated: boolean, timeMs: number, commit: string }>}
 */
export const gitTagFacts = (capture) =>
  new Map(
    capture("git", [
      "for-each-ref",
      "--format=%(refname:strip=2)%09%(objecttype)%09%(creatordate:unix)%09%(*objectname)",
      "refs/tags",
    ])
      .split("\n")
      .map((line) => line.split("\t"))
      .filter(([tag, , seconds]) => tag && /^\d+$/.test(seconds ?? ""))
      .map(([tag, type, seconds, target]) => [
        tag,
        {
          annotated: type === "tag",
          timeMs: Number(seconds) * 1000,
          commit: target ?? "",
        },
      ]),
  );

/**
 * Whether a commit is an ancestor of the checked-out HEAD, the commit being
 * released. Anything that is not a full object id, or that git cannot place,
 * is not.
 *
 * @param {(command: string, args: string[]) => boolean} succeeds runs a command and says whether it exited 0
 * @returns {(commit: string) => boolean}
 */
export const ancestorOfHead = (succeeds) => (commit) =>
  /^[0-9a-f]{40,64}$/.test(commit) &&
  succeeds("git", ["merge-base", "--is-ancestor", commit, "HEAD"]);

/**
 * The versions npm accepted but does not list yet: the registry says "not
 * published", and a publish run tagged the version less than the grace ago.
 * They are not published a second time, which npm refuses.
 *
 * A tag is only evidence, and anyone who can push one can make it, so it
 * counts only when it is an annotated tag (the kind a publish run makes),
 * its time is not in the future (beyond a small clock skew), it is younger
 * than the grace, and the commit it points at is an ancestor of the commit
 * being released. Any other tag is ignored: the version stays pending and is
 * published normally, and npm refusing a real duplicate fails the run. The
 * caller reports every version this holds back; none is ever held silently.
 *
 * @param {string[]} unpublished names whose local version the registry does not list
 * @param {(name: string) => string} versionOf
 * @param {Map<string, { annotated: boolean, timeMs: number, commit: string }>} tagFacts
 * @param {number} nowMs
 * @param {(commit: string) => boolean} isAncestor whether a commit is an ancestor of the released commit
 * @param {number} [graceSeconds]
 * @returns {{ accepted: string[], newestAcceptedMs: number | null }}
 */
export const acceptedNotListed = (
  unpublished,
  versionOf,
  tagFacts,
  nowMs,
  isAncestor,
  graceSeconds = ACCEPTED_GRACE_SECONDS,
) => {
  const factsOf = (name) => tagFacts.get(versionTag(name, versionOf(name)));
  const counts = (facts) =>
    facts !== undefined &&
    facts.annotated &&
    facts.timeMs <= nowMs + CLOCK_SKEW_SECONDS * 1000 &&
    nowMs - facts.timeMs < graceSeconds * 1000 &&
    facts.commit !== "" &&
    isAncestor(facts.commit);
  const accepted = unpublished.filter((name) => counts(factsOf(name)));
  return {
    accepted,
    newestAcceptedMs:
      accepted.length === 0
        ? null
        : Math.max(...accepted.map((name) => factsOf(name).timeMs)),
  };
};

/** The later of two publish times (epoch ms, or null for "never"). */
export const laterOf = (first, second) =>
  first === null && second === null ? null : Math.max(first ?? 0, second ?? 0);

/**
 * `acceptedNotListed` against the repository's own tags and HEAD: which of
 * the unpublished versions are held back, which are left to publish, and the
 * newest held-back tag's time.
 *
 * @param {string} root repository root
 * @param {string[]} unpublished names whose local version the registry does not list
 * @param {(name: string) => string} versionOf
 * @param {number} nowMs
 * @returns {{ accepted: string[], pending: string[], newestAcceptedMs: number | null }}
 */
export const acceptedFromGit = (root, unpublished, versionOf, nowMs) => {
  const capture = (command, args) =>
    execFileSync(command, args, { cwd: root, encoding: "utf8" }).trim();
  const succeeds = (command, args) => {
    try {
      execFileSync(command, args, { cwd: root, stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  };
  const result = acceptedNotListed(
    unpublished,
    versionOf,
    gitTagFacts(capture),
    nowMs,
    ancestorOfHead(succeeds),
  );
  const held = new Set(result.accepted);
  return {
    ...result,
    pending: unpublished.filter((name) => !held.has(name)),
  };
};
