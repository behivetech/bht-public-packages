import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_PER_BATCH,
  describePlan,
  orderByDependencies,
  planBatches,
} from "./publish-batches.mjs";

// The dry-run plan and its printout; the rest of publish-batches is in publish-batches.test.mjs.
const NOW = Date.parse("2026-11-19T12:00:00Z");
const ago = (seconds) => new Date(NOW - seconds * 1000).toISOString();

test("planBatches is the dry-run plan: first wait, then a full gap per batch", () => {
  const names = Array.from({ length: 11 }, (_, i) => `p${i}`);
  const plan = planBatches(names, 9, Date.parse(ago(100)), NOW);
  assert.equal(plan.firstWaitSeconds, 520);
  assert.deepEqual(
    plan.batches.map((b) => b.names.length),
    [9, 2],
  );
  assert.deepEqual(
    plan.batches.map((b) => b.startSeconds),
    [520, 1140],
  );
  const idle = planBatches(names.slice(0, 3), 2, null, NOW);
  assert.deepEqual(
    idle.batches.map((b) => b.startSeconds),
    [0, 620],
  );
  assert.deepEqual(planBatches([], 9, null, NOW), {
    firstWaitSeconds: 0,
    batches: [],
  });
});

test("batching and resume: a re-run plans only what the registry still lacks, dependencies first", () => {
  // 20 packages; every one depends on the one before it, and p0 on a
  // package already published (outside the list, so ignored).
  const all = Array.from({ length: 20 }, (_, i) => `p${i}`);
  const deps = (name) => {
    const index = Number(name.slice(1));
    return index === 0 ? ["published-dep"] : [`p${index - 1}`];
  };
  const shuffled = [...all].reverse();
  const ordered = orderByDependencies(shuffled, deps);
  assert.deepEqual(ordered, all);
  const plan = planBatches(ordered, MAX_PER_BATCH, null, NOW);
  assert.deepEqual(
    plan.batches.map((b) => b.names),
    [all.slice(0, 9), all.slice(9, 18), all.slice(18)],
  );
  assert.deepEqual(
    plan.batches.map((b) => b.startSeconds),
    [0, 620, 1240],
  );
  // Interrupted after the first batch, which went out 100 s ago: the re-run
  // sees 11 left and waits out the rest of the gap before its first batch.
  const left = all.filter((name) => !plan.batches[0].names.includes(name));
  const resumed = planBatches(
    orderByDependencies(left, deps),
    MAX_PER_BATCH,
    Date.parse(ago(100)),
    NOW,
  );
  assert.deepEqual(
    resumed.batches.map((b) => b.names),
    [all.slice(9, 18), all.slice(18)],
  );
  assert.deepEqual(
    resumed.batches.map((b) => b.startSeconds),
    [520, 1140],
  );
});

test("describePlan is the dry-run printout: versions, new marks and the schedule", () => {
  const versions = { "@a/x": "1.0.0", "@a/y": "2.1.0", "@a/z": "0.1.0" };
  const plan = planBatches(
    ["@a/x", "@a/y", "@a/z"],
    2,
    Date.parse(ago(20)),
    NOW,
  );
  const lines = describePlan(plan, {
    size: 2,
    versionOf: (name) => versions[name],
    isNew: (name) => name === "@a/z",
  });
  assert.deepEqual(lines, [
    "3 version(s) to publish (1 new package(s), 2 update(s)), 2 batch(es) of up to 2 (cap 9), at least 620 s apart (10:00 to wait before the first):",
    "  batch 1 at +10:00: @a/x@1.0.0, @a/y@2.1.0",
    "  batch 2 at +20:20: @a/z@0.1.0 (new)",
  ]);
  assert.deepEqual(
    describePlan(planBatches([], 9, null, NOW), {
      size: 9,
      versionOf: () => "",
      isNew: () => false,
    }),
    [
      "0 version(s) to publish (0 new package(s), 0 update(s)), 0 batch(es) of up to 9 (cap 9), at least 620 s apart (0:00 to wait before the first).",
    ],
  );
});
