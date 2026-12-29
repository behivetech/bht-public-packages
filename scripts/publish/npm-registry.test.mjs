import assert from "node:assert/strict";
import { test } from "node:test";
import { loadModule } from "./test-support.mjs";

const {
  SERVED_TIMEOUT_SECONDS,
  inspectPackages,
  mapLimit,
  newestPublish,
  versionState,
  waitUntilServed,
} = await loadModule("npm-registry.mjs");

const REGISTRY = "https://registry.example.test";

/** Runs `body` with `fetch` answering from `answers` by package path. */
const withFetch = async (answers, body) => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const name = decodeURIComponent(new URL(url).pathname.slice(1));
    const { status, json } = answers[name];
    return { status, json: async () => json };
  };
  try {
    return await body();
  } finally {
    globalThis.fetch = original;
  }
};

const VERSIONS = {
  "@a/old": "1.0.0",
  "@a/updated": "2.1.0",
  "@a/new": "0.1.0",
  "@a/limited": "1.0.0",
  "@a/down": "1.0.0",
};
const versionOf = (name) => VERSIONS[name];

test("inspectPackages counts new packages and updates as unpublished, and the newest publish", async () => {
  const result = await withFetch(
    {
      "@a/old": {
        status: 200,
        json: {
          versions: { "1.0.0": {} },
          time: {
            created: "2026-01-01T00:00:00Z",
            "1.0.0": "2026-01-01T00:00:00Z",
          },
        },
      },
      "@a/updated": {
        status: 200,
        json: {
          versions: { "2.0.0": {} },
          time: {
            created: "2026-02-01T00:00:00Z",
            "2.0.0": "2026-11-19T11:00:00Z",
            modified: "2026-11-20T00:00:00Z",
          },
        },
      },
      "@a/new": { status: 404 },
      "@a/limited": { status: 429 },
      "@a/down": { status: 503 },
    },
    () =>
      inspectPackages(
        REGISTRY,
        ["@a/old", "@a/updated", "@a/new", "@a/limited", "@a/down"],
        versionOf,
      ),
  );
  assert.deepEqual(result.unpublished, ["@a/updated", "@a/new"]);
  assert.deepEqual(result.missing, ["@a/new"]);
  assert.deepEqual(result.published, ["@a/old"]);
  assert.deepEqual(result.unknown, [
    { name: "@a/limited", status: 429 },
    { name: "@a/down", status: 503 },
  ]);
  // The update of @a/updated, not its `modified` (a dist-tag or deprecation).
  assert.equal(result.newestPublishMs, Date.parse("2026-11-19T11:00:00Z"));
});

test("inspectPackages never counts an unclear answer as published or unpublished", async () => {
  const result = await withFetch({ "@a/old": { status: 500 } }, () =>
    inspectPackages(REGISTRY, ["@a/old"], versionOf),
  );
  assert.deepEqual(result.unpublished, []);
  assert.deepEqual(result.published, []);
  assert.equal(result.unknown.length, 1);
  assert.equal(result.newestPublishMs, null);
});

test("inspectPackages treats a timeout or a dropped connection as no clear answer", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const name = decodeURIComponent(new URL(url).pathname.slice(1));
    if (name === "@a/old") {
      const error = new Error("The operation was aborted due to timeout");
      error.name = "TimeoutError";
      throw error;
    }
    throw new TypeError("fetch failed");
  };
  try {
    const result = await inspectPackages(
      REGISTRY,
      ["@a/old", "@a/new"],
      versionOf,
    );
    assert.deepEqual(result.unknown, [
      { name: "@a/old", status: "timeout" },
      { name: "@a/new", status: "no answer" },
    ]);
    assert.deepEqual(result.unpublished, []);
    assert.deepEqual(result.published, []);
  } finally {
    globalThis.fetch = original;
  }
});

const NOW = Date.parse("2026-11-19T12:00:00Z");
const ago = (seconds) => new Date(NOW - seconds * 1000).toISOString();

test("newestPublish picks the latest version publish, updates included, never modified", () => {
  assert.equal(newestPublish([]), null);
  assert.equal(newestPublish([undefined, { created: "not a date" }]), null);
  assert.equal(
    newestPublish([
      { created: ago(9000), "1.0.0": ago(9000), "1.1.0": ago(30) },
      undefined,
      { created: ago(400), "0.1.0": ago(400), modified: ago(1) },
    ]),
    Date.parse(ago(30)),
  );
});

test("versionState tells new packages, updates and published versions apart", () => {
  const packument = { versions: { "1.0.0": {}, "1.1.0": {} } };
  assert.equal(versionState(404, undefined, "1.0.0"), "new");
  assert.equal(versionState(200, packument, "1.1.0"), "published");
  assert.equal(versionState(200, packument, "1.2.0"), "update");
  assert.equal(versionState(200, {}, "1.0.0"), "update");
  assert.equal(versionState(429, undefined, "1.0.0"), "unknown");
  assert.equal(versionState(500, undefined, "1.0.0"), "unknown");
});

test("mapLimit keeps order and never exceeds the limit", async () => {
  let active = 0;
  let peak = 0;
  const results = await mapLimit([1, 2, 3, 4, 5, 6], 2, async (n) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((done) => setTimeout(done, 5));
    active -= 1;
    return n * 2;
  });
  assert.deepEqual(results, [2, 4, 6, 8, 10, 12]);
  assert.equal(peak, 2);
  assert.deepEqual(await mapLimit([], 8, async (n) => n), []);
});

/** A clock `sleep` advances, and the `ask` answers a wait is given in turn (the last one repeats). */
const servedHarness = (answers) => {
  let time = 0;
  let asked = 0;
  const lines = [];
  return {
    asked: () => asked,
    lines,
    elapsedSeconds: () => time / 1_000,
    overrides: {
      log: (line) => lines.push(line),
      now: () => time,
      sleep: async (ms) => {
        time += ms;
      },
      ask: async () => {
        const answer = answers[Math.min(asked, answers.length - 1)];
        asked += 1;
        if (answer instanceof Error) throw answer;
        return { status: answer.status, json: async () => answer.json };
      },
    },
  };
};

const SERVED = { status: 200, json: { versions: { "1.0.0": {} } } };
const NOT_SERVED = { status: 404, json: {} };

test("waitUntilServed returns as soon as the registry serves the version", async () => {
  const harness = servedHarness([SERVED]);
  await waitUntilServed(REGISTRY, "@scope/a", "1.0.0", harness.overrides);
  assert.equal(harness.asked(), 1);
  assert.equal(harness.elapsedSeconds(), 0);
  assert.deepEqual(harness.lines, []);
});

test("waitUntilServed reports progress about once a minute, naming the version", async () => {
  const threeMinutes = Array.from({ length: 18 }, () => NOT_SERVED);
  const harness = servedHarness([...threeMinutes, SERVED]);
  await waitUntilServed(REGISTRY, "@scope/a", "1.0.0", harness.overrides);
  assert.deepEqual(harness.lines, [
    `Waiting for npm to serve @scope/a@1.0.0: 60 s of ${SERVED_TIMEOUT_SECONDS} s.`,
    `Waiting for npm to serve @scope/a@1.0.0: 120 s of ${SERVED_TIMEOUT_SECONDS} s.`,
    `Waiting for npm to serve @scope/a@1.0.0: 180 s of ${SERVED_TIMEOUT_SECONDS} s.`,
  ]);
});

test("waitUntilServed outlasts the four minutes npm took for a new package", async () => {
  const fourMinutes = Array.from({ length: 24 }, () => NOT_SERVED);
  const harness = servedHarness([...fourMinutes, SERVED]);
  await waitUntilServed(REGISTRY, "@scope/a", "1.0.0", harness.overrides);
  assert.equal(harness.elapsedSeconds(), 240);
});

test("waitUntilServed asks again after a request that failed", async () => {
  const harness = servedHarness([
    new Error("The operation was aborted due to timeout"),
    { status: 502, json: {} },
    SERVED,
  ]);
  await waitUntilServed(REGISTRY, "@scope/a", "1.0.0", harness.overrides);
  assert.equal(harness.asked(), 3);
});

test("waitUntilServed gives up at the deadline, naming the version and the wait", async () => {
  const harness = servedHarness([NOT_SERVED]);
  await assert.rejects(
    waitUntilServed(REGISTRY, "@scope/a", "1.0.0", harness.overrides),
    new RegExp(
      `@scope/a@1\\.0\\.0: published, but npm has not served it after ${SERVED_TIMEOUT_SECONDS} s`,
    ),
  );
  assert.equal(harness.elapsedSeconds(), SERVED_TIMEOUT_SECONDS);
});

test("waitUntilServed names the last answer when npm never answers", async () => {
  const timeout = new Error("The operation was aborted due to timeout");
  timeout.name = "TimeoutError";
  const harness = servedHarness([timeout]);
  await assert.rejects(
    waitUntilServed(REGISTRY, "@scope/a", "1.0.0", harness.overrides),
    /last answer: the request failed \(TimeoutError\)/,
  );
});
