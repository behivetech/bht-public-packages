import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ACCEPTED_GRACE_SECONDS,
  CLOCK_SKEW_SECONDS,
  acceptedNotListed,
  ancestorOfHead,
  gitTagFacts,
  laterOf,
  versionTag,
} from "./accepted-versions.mjs";

const NOW = Date.parse("2026-11-19T12:00:00Z");
const secondsAgo = (seconds) => NOW - seconds * 1000;
const HEAD_SIDE = "a".repeat(40);
const ELSEWHERE = "b".repeat(40);
const isAncestor = (commit) => commit === HEAD_SIDE;
const tag = (seconds, facts = {}) => ({
  annotated: true,
  timeMs: secondsAgo(seconds),
  commit: HEAD_SIDE,
  ...facts,
});
const held = (facts) =>
  acceptedNotListed(
    ["@a/x"],
    () => "2.0.1",
    new Map([[versionTag("@a/x", "2.0.1"), facts]]),
    NOW,
    isAncestor,
  ).accepted;

test("acceptedNotListed holds back a version tagged within the hour", () => {
  const versionOf = () => "2.0.1";
  const tagFacts = new Map([
    [versionTag("@a/fresh", "2.0.1"), tag(700)],
    [versionTag("@a/newer", "2.0.1"), tag(650)],
    // Another version's tag says nothing about this one.
    [versionTag("@a/other", "2.0.0"), tag(60)],
  ]);
  assert.deepEqual(
    acceptedNotListed(
      ["@a/fresh", "@a/newer", "@a/other", "@a/untagged"],
      versionOf,
      tagFacts,
      NOW,
      isAncestor,
    ),
    { accepted: ["@a/fresh", "@a/newer"], newestAcceptedMs: secondsAgo(650) },
  );
  assert.deepEqual(
    acceptedNotListed(["@a/untagged"], versionOf, tagFacts, NOW, isAncestor),
    { accepted: [], newestAcceptedMs: null },
  );
  assert.deepEqual(held(tag(1)), ["@a/x"]);
});

test("acceptedNotListed ignores a tag that is not evidence of a publish", () => {
  // Older than the grace: npm should have listed it by now.
  assert.deepEqual(held(tag(ACCEPTED_GRACE_SECONDS)), []);
  // Dated in the future: it would hold every run back for as long as it says.
  assert.deepEqual(held(tag(-3600)), []);
  assert.deepEqual(held(tag(-(CLOCK_SKEW_SECONDS + 1))), []);
  // A small clock difference between two machines is fine.
  assert.deepEqual(held(tag(-CLOCK_SKEW_SECONDS)), ["@a/x"]);
  // A lightweight tag: a publish run makes annotated ones.
  assert.deepEqual(held(tag(60, { annotated: false })), []);
  // On a commit that is not an ancestor of the one being published, or on none.
  assert.deepEqual(held(tag(60, { commit: ELSEWHERE })), []);
  assert.deepEqual(held(tag(60, { commit: "" })), []);
});

test("ancestorOfHead asks git only about a full object id", () => {
  const calls = [];
  const check = ancestorOfHead((command, args) => {
    calls.push([command, ...args]);
    return args[2] === HEAD_SIDE;
  });
  assert.equal(check(HEAD_SIDE), true);
  assert.equal(check(ELSEWHERE), false);
  assert.deepEqual(calls[0], [
    "git",
    "merge-base",
    "--is-ancestor",
    HEAD_SIDE,
    "HEAD",
  ]);
  calls.length = 0;
  assert.equal(check(""), false);
  assert.equal(check("--help"), false);
  assert.equal(check("main"), false);
  assert.deepEqual(calls, []);
});

test("laterOf picks the newer publish time, and none when there is none", () => {
  assert.equal(laterOf(null, null), null);
  assert.equal(laterOf(5, null), 5);
  assert.equal(laterOf(null, 7), 7);
  assert.equal(laterOf(9, 7), 9);
});

test("gitTagFacts reads each tag's kind, time and commit, and skips odd lines", () => {
  const calls = [];
  const facts = gitTagFacts((command, args) => {
    calls.push([command, ...args]);
    return [
      `@a/x@1.0.0\ttag\t1795000000\t${"a".repeat(40)}`,
      // A lightweight tag points at its commit directly: nothing to peel.
      "@a/y@2.0.0\tcommit\t1795000620\t",
      "broken",
      "\ttag\tx\t",
      "",
    ].join("\n");
  });
  assert.deepEqual(
    [...facts],
    [
      [
        "@a/x@1.0.0",
        { annotated: true, timeMs: 1795000000000, commit: "a".repeat(40) },
      ],
      ["@a/y@2.0.0", { annotated: false, timeMs: 1795000620000, commit: "" }],
    ],
  );
  assert.equal(calls[0][1], "for-each-ref");
  assert.match(calls[0][2], /objecttype.*creatordate:unix.*\*objectname/);
  assert.equal(calls[0].at(-1), "refs/tags");
});
