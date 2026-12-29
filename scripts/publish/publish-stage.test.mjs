import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  LONG_AGO,
  TOKEN,
  git,
  importFromWorkspace,
  packageName,
  scenario,
  withProcessEnv,
} from "./test-support.mjs";

// A staging run (`--stage`), run in this process with a clock that sleeps instantly: the real waits are 620 s long.
const CORE = packageName({ name: "core" });
const BUTTON = packageName({ name: "button" });
const CARD = packageName({ name: "card" });
const CHAIN = [
  { name: "button", version: "1.1.0", dependencies: [CORE] },
  { name: "card", version: "2.0.0", dependencies: [BUTTON] },
  { name: "core", version: "1.0.0" },
];
const PUBLISHED = {
  [BUTTON]: { "1.0.0": LONG_AGO },
  [CARD]: { "1.9.0": LONG_AGO },
};
const STAGE = { batch: 9, dryRun: false, stage: true };

const open = [];
const make = async (options) => {
  const s = await scenario(options);
  open.push(s);
  s.lib = await importFromWorkspace(s.ws, "publish-run.mjs");
  return s;
};
after(() => Promise.all(open.map((s) => s.close())));

/** A clock that moves forward by what it is asked to sleep, and notes how many versions were staged at each sleep. */
const virtualClock = (s) => {
  let offset = 0;
  const sleeps = [];
  return {
    sleeps,
    now: () => Date.now() + offset,
    sleep: async (ms) => {
      sleeps.push({ ms, stagedBefore: s.stub.readStaged().length });
      offset += ms;
    },
  };
};

/** Runs the command in this process; `extra.env` changes the environment (an `undefined` value removes a variable). */
const run = (s, clock, options = STAGE, extra = {}) => {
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
        registry: s.registry.url,
      });
      return { lines };
    } catch (error) {
      return { lines, error };
    }
  });
};

const calls = (s, ...words) =>
  s.stub
    .readCalls()
    .filter((call) => words.every((word, index) => call.args[index] === word));

const noToken = (s, lines) => {
  assert.equal(lines.join("\n").includes(TOKEN), false);
  s.stub.readCalls().forEach((call) => {
    assert.equal(JSON.stringify(call.args).includes(TOKEN), false);
    assert.equal(JSON.stringify(call.env).includes(TOKEN), false);
  });
};

describe("the --stage argument", () => {
  it("is read beside the other arguments, and is absent without it", async () => {
    const { parseArgs } = await importFromWorkspace(
      (await make({ packages: [] })).ws,
      "publish-local.mjs",
    );
    assert.equal("stage" in parseArgs([]), false);
    assert.deepEqual(parseArgs(["--stage", "--batch", "3", "--dry-run"]), {
      batch: 3,
      dryRun: true,
      stage: true,
    });
  });
});

describe("a staging run", () => {
  it("stages in batches of nine with the 620 s gap, publishes and tags nothing, and keeps the token out of arguments", async () => {
    const packages = Array.from({ length: 11 }, (_, index) => ({
      name: `p${String(index + 1).padStart(2, "0")}`,
    }));
    const s = await make({ packages });
    const clock = virtualClock(s);
    const { lines, error } = await run(s, clock);
    assert.equal(error, undefined);
    assert.equal(s.stub.readStaged().length, 11);
    assert.deepEqual(s.stub.readPublished(), []);
    assert.deepEqual(
      clock.sleeps.map((sleep) => sleep.stagedBefore),
      [9],
    );
    assert.ok(clock.sleeps[0].ms >= 619_000 && clock.sleeps[0].ms <= 620_000);
    assert.equal(git(s.ws.root, "tag", "-l"), "");
    assert.equal(existsSync(join(s.ws.root, ".publish", "publish-record.json")), false);
    assert.equal(calls(s, "publish").length, 0);
    assert.ok(lines.some((line) => /^Done: staged 11 version\(s\)\./.test(line)));
    assert.ok(lines.some((line) => line.includes("Staged Packages")));
    assert.ok(lines.some((line) => line.includes("pnpm stage approve")));
    noToken(s, lines);
  });

  it("calls `pnpm stage publish` with the publish flags, and hands the token over only in a temporary npmrc", async () => {
    const s = await make({ packages: [{ name: "core" }] });
    const { error } = await run(s, virtualClock(s));
    assert.equal(error, undefined);
    const registry = `${s.registry.url.replace(/\/+$/, "")}/`;
    const [stage] = calls(s, "stage", "publish");
    assert.deepEqual(stage.args, [
      "stage",
      "publish",
      "--no-git-checks",
      "--ignore-scripts",
      "--ignore-pnpmfile",
      "--access",
      "public",
      "--registry",
      registry,
    ]);
    assert.ok(stage.npmrc.includes(TOKEN));
    const [list] = calls(s, "stage", "list");
    assert.deepEqual(list.args, [
      "stage",
      "list",
      "--json",
      "--ignore-pnpmfile",
      "--registry",
      registry,
    ]);
    assert.ok(list.npmrc.includes(TOKEN));
    assert.equal(list.env.npm_config_userconfig === undefined, false);
  });

  it("leaves out a version that is staged already, and waits the gap after the newest staging", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const preset = [
      {
        name: BUTTON,
        version: "1.1.0",
        stagedAt: new Date(Date.now() - 100_000).toISOString(),
      },
    ];
    const clock = virtualClock(s);
    const { lines, error } = await run(s, clock, STAGE, {
      env: { STUB_STAGE_PRESET: JSON.stringify(preset) },
    });
    assert.equal(error, undefined);
    assert.deepEqual(
      s.stub.readStaged().map((entry) => entry.name),
      [CORE, CARD],
    );
    assert.equal(clock.sleeps.length, 1);
    assert.equal(clock.sleeps[0].stagedBefore, 0);
    assert.ok(clock.sleeps[0].ms >= 510_000 && clock.sleeps[0].ms <= 520_000);
    noToken(s, lines);
  });

  it("resumes after a failure: stages what is left after the gap and never stages a version twice", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const clock = virtualClock(s);
    const first = await run(s, clock, STAGE, {
      env: { STUB_FAIL_PUBLISH: CARD },
    });
    assert.match(first.error?.message ?? "", /^Command failed: pnpm stage publish/);
    assert.deepEqual(
      s.stub.readStaged().map((entry) => entry.name),
      [CORE, BUTTON],
    );
    const second = await run(s, clock);
    assert.equal(second.error, undefined);
    assert.deepEqual(
      s.stub.readStaged().map((entry) => entry.name),
      [CORE, BUTTON, CARD],
    );
    assert.equal(clock.sleeps.length, 1);
    assert.ok(clock.sleeps[0].ms >= 619_000 && clock.sleeps[0].ms <= 620_000);
    assert.equal(git(s.ws.root, "tag", "-l"), "");
  });

  it("ends with one line when nothing is left to stage", async () => {
    const s = await make({ packages: [{ name: "core" }] });
    const preset = [{ name: CORE, version: "1.0.0" }];
    const { lines, error } = await run(s, virtualClock(s), STAGE, {
      env: { STUB_STAGE_PRESET: JSON.stringify(preset) },
    });
    assert.equal(error, undefined);
    assert.ok(lines.includes("Done: nothing was left to stage."));
    assert.equal(calls(s, "stage", "publish").length, 0);
    assert.equal(calls(s, "install").length, 0);
  });
});

describe("a staged list that cannot be read", () => {
  const BAD_ANSWERS = ["", "not json", "{}", '{"staged":"yes"}', '[{"version":"1.0.0"}]', "[1]"];
  BAD_ANSWERS.forEach((raw) => {
    it(`stops the run before anything is built or staged: ${JSON.stringify(raw)}`, async () => {
      const s = await make({ packages: [{ name: "core" }] });
      const { error } = await run(s, virtualClock(s), STAGE, {
        env: { STUB_STAGE_LIST_RAW: raw },
      });
      assert.match(error?.message ?? "", /list of staged versions could not be read/);
      assert.deepEqual(s.stub.readStaged(), []);
      assert.equal(calls(s, "install").length, 0);
      assert.equal(calls(s, "stage", "publish").length, 0);
    });
  });

  it("stops when the list command itself fails", async () => {
    const s = await make({ packages: [{ name: "core" }] });
    const { error } = await run(s, virtualClock(s), STAGE, {
      env: { STUB_STAGE_LIST_FAIL: "1" },
    });
    assert.match(error?.message ?? "", /^Command failed: pnpm stage list/);
    assert.deepEqual(s.stub.readStaged(), []);
  });

  it("reads the list under a wrapping key, and an empty list as nothing staged", async () => {
    const s = await make({ packages: [{ name: "core" }] });
    const { error } = await run(s, virtualClock(s), STAGE, {
      env: { STUB_STAGE_LIST_RAW: '{"staged":[]}' },
    });
    assert.equal(error, undefined);
    assert.equal(s.stub.readStaged().length, 1);
  });
});

describe("a staging run without a token, and a dry run", () => {
  it("stops a real run before asking anything", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const { error } = await run(s, virtualClock(s), STAGE, {
      env: { NPM_TOKEN: undefined },
    });
    assert.match(error?.message ?? "", /^No npmjs token/);
    assert.deepEqual(s.stub.readCalls(), []);
  });

  it("prints the plan as 'stage' and sends nothing, asking only for the staged list", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const { lines, error } = await run(s, virtualClock(s), {
      ...STAGE,
      dryRun: true,
    });
    assert.equal(error, undefined);
    assert.ok(lines.some((line) => /version\(s\) to stage \(/.test(line)));
    assert.equal(lines.some((line) => /to publish/.test(line)), false);
    assert.ok(lines.includes("Dry run: nothing staged, nothing tagged."));
    assert.deepEqual(
      s.stub.readCalls().map((call) => call.args.slice(0, 2).join(" ")),
      ["stage list"],
    );
    assert.equal(existsSync(join(s.ws.root, ".publish", "publish-record.json")), false);
    noToken(s, lines);
  });

  it("without a token still prints the plan, and says the staged versions are not known", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const { lines, error } = await run(
      s,
      virtualClock(s),
      { ...STAGE, dryRun: true },
      { env: { NPM_TOKEN: undefined } },
    );
    assert.equal(error, undefined);
    assert.ok(lines.some((line) => /Dry run, warning: no npm token/.test(line)));
    assert.deepEqual(s.stub.readCalls(), []);
  });
});
