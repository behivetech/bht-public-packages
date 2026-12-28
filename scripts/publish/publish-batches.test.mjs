import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BATCH_GAP_SECONDS,
  MAX_PER_BATCH,
  assertNoUnknown,
  buildClosure,
  formatDuration,
  installDependencies,
  orderByDependencies,
  scheduleOffsets,
  toBatches,
  waitSeconds,
} from "./publish-batches.mjs";

const NOW = Date.parse("2026-11-19T12:00:00Z");
const ago = (seconds) => new Date(NOW - seconds * 1000).toISOString();

test("a batch is nine per batch and 620 seconds apart", () => {
  assert.equal(MAX_PER_BATCH, 9);
  assert.equal(BATCH_GAP_SECONDS, 620);
  assert.equal(formatDuration(BATCH_GAP_SECONDS), "10:20");
});

test("toBatches splits in order and rejects a bad size", () => {
  const items = Array.from({ length: 20 }, (_, i) => `p${i}`);
  const batches = toBatches(items);
  assert.deepEqual(
    batches.map((b) => b.length),
    [9, 9, 2],
  );
  assert.deepEqual(batches.flat(), items);
  assert.deepEqual(toBatches([]), []);
  assert.deepEqual(toBatches(["a", "b", "c"], 2), [["a", "b"], ["c"]]);
  assert.throws(() => toBatches(items, 0), /positive integer/);
  assert.throws(() => toBatches(items, 1.5), /positive integer/);
});

test("orderByDependencies puts new dependencies first and ignores outside ones", () => {
  const deps = { a: ["b", "outside"], b: ["c"], c: [], d: [] };
  const order = orderByDependencies(["a", "b", "c", "d"], (n) => deps[n]);
  assert.equal(order.length, 4);
  assert.ok(order.indexOf("c") < order.indexOf("b"));
  assert.ok(order.indexOf("b") < order.indexOf("a"));
  assert.deepEqual(
    orderByDependencies(["x", "y"], () => []),
    ["x", "y"],
  );
});

test("orderByDependencies fails loudly on a cycle", () => {
  const deps = { a: ["b"], b: ["a"], c: [] };
  assert.throws(
    () => orderByDependencies(["a", "b", "c"], (n) => deps[n]),
    /cycle.*a, b/,
  );
});

test("scheduleOffsets spaces batches by the gap, none after the last", () => {
  assert.deepEqual(scheduleOffsets(3), [0, 620, 1240]);
  assert.deepEqual(scheduleOffsets(0), []);
});

test("installDependencies skips devDependencies", () => {
  assert.deepEqual(
    installDependencies({
      dependencies: { a: "1" },
      peerDependencies: { b: "1" },
      optionalDependencies: { c: "1" },
      devDependencies: { d: "1" },
    }),
    ["a", "b", "c"],
  );
  assert.deepEqual(installDependencies({}), []);
});

test("waitSeconds counts the gap from the newest publish", () => {
  assert.equal(waitSeconds(null, NOW), 0);
  assert.equal(waitSeconds(Date.parse(ago(100)), NOW), 520);
  assert.equal(waitSeconds(Date.parse(ago(620)), NOW), 0);
  assert.equal(waitSeconds(Date.parse(ago(5000)), NOW), 0);
  assert.equal(waitSeconds(NOW - 100.5 * 1000, NOW), 520);
});

test("assertNoUnknown fails closed on an unclear registry answer", () => {
  assert.doesNotThrow(() => assertNoUnknown([]));
  assert.throws(
    () =>
      assertNoUnknown([
        { name: "@a/x", status: 429 },
        { name: "@a/y", status: 503 },
      ]),
    /@a\/x \(429\), @a\/y \(503\)/,
  );
});

test("buildClosure names the packages and everything they need, any dependency field, once", () => {
  const manifests = new Map([
    ["@a/card", { dependencies: { "@a/button": "workspace:*", react: "1" } }],
    ["@a/button", { devDependencies: { "@a/core": "workspace:*" } }],
    ["@a/core", { peerDependencies: { "@a/tooling": "workspace:*" } }],
    ["@a/tooling", {}],
    ["@a/badge", { dependencies: { "@a/core": "workspace:*" } }],
  ]);
  assert.deepEqual(buildClosure(["@a/card"], manifests), [
    "@a/card",
    "@a/button",
    "@a/core",
    "@a/tooling",
  ]);
  assert.deepEqual(buildClosure(["@a/core", "@a/core"], manifests), [
    "@a/core",
    "@a/tooling",
  ]);
  assert.deepEqual(buildClosure(["@a/missing"], manifests), []);
});
