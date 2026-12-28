import assert from "node:assert/strict";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  LONG_AGO,
  TOKEN,
  git,
  importFromWorkspace,
  packageName,
  scenario,
  tempDir,
  withProcessEnv,
} from "./test-support.mjs";

// The batch rules, run in this process with a clock that sleeps instantly: the real waits are 620 s long.
const CORE = packageName({ name: "core" });
const BUTTON = packageName({ name: "button" });
const CARD = packageName({ name: "card" });
const CHAIN = [
  { name: "button", version: "1.1.0", dependencies: [CORE] },
  { name: "card", version: "2.0.0", dependencies: [BUTTON] },
  { name: "core", version: "1.0.0" },
];

const open = [];
const make = async (options) => {
  const s = await scenario(options);
  open.push(s);
  s.lib = await importFromWorkspace(s.ws, "publish-run.mjs");
  return s;
};
after(() => Promise.all(open.map((s) => s.close())));

/** A clock that moves forward by what it is asked to sleep, and notes how many versions were out at each sleep. */
const virtualClock = (s) => {
  let offset = 0;
  const sleeps = [];
  return {
    sleeps,
    now: () => Date.now() + offset,
    sleep: async (ms) => {
      sleeps.push({ ms, publishedBefore: s.stub.readPublished().length });
      offset += ms;
    },
  };
};

/** Runs the publish in this process, like the command, and returns what it logged. */
const run = (s, clock, options = { batch: 9, dryRun: false }, extra = {}) => {
  const lines = [];
  const { STUB_FAIL_PUBLISH, ...env } = {
    ...s.env,
    NPM_TOKEN: TOKEN,
    ...extra.env,
  };
  return withProcessEnv({ ...env, STUB_FAIL_PUBLISH }, async () => {
    try {
      await s.lib.runPublish(options, {
        root: s.ws.root,
        log: (line) => lines.push(line),
        stdio: "ignore",
        tmp: s.tmp,
        now: clock.now,
        sleep: clock.sleep,
        requestTimeoutMs: extra.requestTimeoutMs,
        registry: s.registry.url,
      });
      return { lines };
    } catch (error) {
      return { lines, error };
    }
  });
};

const noToken = (s, lines) => {
  assert.equal(lines.join("\n").includes(TOKEN), false);
  s.stub.readCalls().forEach((call) => {
    assert.equal(JSON.stringify(call.env).includes(TOKEN), false);
  });
};

describe("batches", () => {
  it("publishes at most the batch size, then waits 620 s after the newest publish before the next batch", async () => {
    const s = await make({
      packages: CHAIN,
      published: {
        [BUTTON]: { "1.0.0": LONG_AGO },
        [CARD]: { "1.9.0": LONG_AGO },
      },
    });
    const clock = virtualClock(s);
    const { lines, error } = await run(s, clock, { batch: 2, dryRun: false });
    assert.equal(error, undefined);
    assert.deepEqual(
      s.stub.readPublished().map((entry) => entry.name),
      [CORE, BUTTON, CARD],
    );
    assert.equal(clock.sleeps.length, 1);
    assert.equal(clock.sleeps[0].publishedBefore, 2);
    assert.ok(
      clock.sleeps[0].ms >= 619_000 && clock.sleeps[0].ms <= 620_000,
      String(clock.sleeps[0].ms),
    );
    assert.ok(
      lines.some((line) => /^1 left\. Next batch starts at/.test(line)),
    );
    assert.deepEqual(git(s.ws.root, "tag", "-l").split("\n"), [
      `${BUTTON}@1.1.0`,
      `${CARD}@2.0.0`,
      `${CORE}@1.0.0`,
    ]);
    noToken(s, lines);
  });

  it("never publishes more than nine versions in one batch", async () => {
    const packages = Array.from({ length: 11 }, (_, index) => ({
      name: `p${String(index + 1).padStart(2, "0")}`,
    }));
    const s = await make({ packages });
    const clock = virtualClock(s);
    const { error } = await run(s, clock);
    assert.equal(error, undefined);
    assert.equal(s.stub.readPublished().length, 11);
    assert.deepEqual(
      clock.sleeps.map((sleep) => sleep.publishedBefore),
      [9],
    );
    assert.ok(clock.sleeps[0].ms >= 619_000);
  });

  it("resumes after a failed publish: publishes what is left after the gap, and tags everything the runs published", async () => {
    const s = await make({
      packages: CHAIN,
      published: {
        [BUTTON]: { "1.0.0": LONG_AGO },
        [CARD]: { "1.9.0": LONG_AGO },
      },
    });
    const clock = virtualClock(s);
    const first = await run(s, clock, undefined, {
      env: { STUB_FAIL_PUBLISH: CARD },
    });
    assert.match(first.error?.message ?? "", /^Command failed: pnpm publish/);
    assert.deepEqual(
      s.stub.readPublished().map((entry) => entry.name),
      [CORE, BUTTON],
    );
    assert.equal(git(s.ws.root, "tag", "-l"), "");

    const second = await run(s, clock);
    assert.equal(second.error, undefined);
    assert.deepEqual(
      s.stub.readPublished().map((entry) => entry.name),
      [CORE, BUTTON, CARD],
    );
    assert.equal(clock.sleeps.length, 1);
    assert.ok(clock.sleeps[0].ms >= 619_000 && clock.sleeps[0].ms <= 620_000);
    assert.deepEqual(git(s.ws.root, "tag", "-l").split("\n"), [
      `${BUTTON}@1.1.0`,
      `${CARD}@2.0.0`,
      `${CORE}@1.0.0`,
    ]);
    const record = JSON.parse(
      readFileSync(join(s.ws.root, ".publish", "publish-record.json"), "utf8"),
    );
    assert.deepEqual([...record.published].sort(), [BUTTON, CARD, CORE].sort());
    noToken(s, [...first.lines, ...second.lines]);
  });
});

describe("the run's lock", () => {
  it("is held until the tags are made, and gone after the run", async () => {
    const s = await make({ packages: [{ name: "core" }] });
    // A `git` that notes whether the lock exists whenever a tag is created, then runs the real one.
    const shimDir = tempDir("publish-git-shim-");
    const seen = join(shimDir, "seen.txt");
    const shim = join(shimDir, "git");
    const real = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
    writeFileSync(
      shim,
      `#!${process.execPath}
const { appendFileSync, existsSync } = require("node:fs");
const { spawnSync } = require("node:child_process");
const args = process.argv.slice(2);
if (args[0] === "tag" && args[1] === "-a") {
  appendFileSync(${JSON.stringify(seen)}, existsSync(".publish/lock") + "\\n");
}
process.exit(spawnSync(${JSON.stringify(real)}, args, { stdio: "inherit" }).status);
`,
    );
    chmodSync(shim, 0o755);
    const { error } = await run(s, virtualClock(s), undefined, {
      env: { PATH: `${shimDir}:${s.env.PATH}` },
    });
    assert.equal(error, undefined);
    assert.equal(readFileSync(seen, "utf8"), "true\n");
    assert.equal(existsSync(join(s.ws.root, ".publish", "lock")), false);
  });
});

describe("a registry that does not answer", () => {
  it("stops on a timeout, naming the package, and publishes nothing", async () => {
    const s = await make({ packages: CHAIN, failures: { [BUTTON]: "hang" } });
    const { error } = await run(s, virtualClock(s), undefined, {
      requestTimeoutMs: 150,
    });
    assert.match(
      error?.message ?? "",
      /The registry gave no clear answer for: .*atoms\.button \(timeout\)/,
    );
    assert.deepEqual(s.stub.readCalls(), []);
    assert.equal(git(s.ws.root, "tag", "-l"), "");
  });

  it("stops when more than one package answers with an error, naming each", async () => {
    const s = await make({
      packages: CHAIN,
      failures: { [CORE]: 500, [CARD]: 503 },
    });
    const { error } = await run(s, virtualClock(s));
    assert.match(
      error?.message ?? "",
      /atoms\.card \(503\), .*atoms\.core \(500\)|atoms\.core \(500\), .*atoms\.card \(503\)/,
    );
    assert.deepEqual(s.stub.readCalls(), []);
  });
});
