import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  BUTTON,
  CARD,
  CHAIN,
  CORE,
  PUBLISHED,
  STAGE,
  calls,
  closeAll,
  make,
  noToken,
  pack,
  run,
  virtualClock,
} from "./test-stage-setup.mjs";
import { LONG_AGO, git, importFromWorkspace } from "./test-support.mjs";

// A staging run (`--stage`) after a pack run, in this process with a clock that sleeps instantly.
after(closeAll);

const BEFORE =
  "Staged before this run: check these before approving (or reject them):";
const manifestOf = (s) =>
  JSON.parse(
    readFileSync(join(s.ws.root, ".publish", "pack", "manifest.json"), "utf8"),
  );
const names = (s) => s.stub.readStaged().map((entry) => entry.name);

/** A scenario that is packed already. */
const packed = async (options = { packages: CHAIN, published: PUBLISHED }) => {
  const s = await make(options);
  const clock = virtualClock(s);
  await pack(s, clock);
  return { s, clock };
};

describe("the --stage argument", () => {
  it("is read beside the other arguments, and is absent without it", async () => {
    const s = await make({ packages: [] });
    const { parseArgs } = await importFromWorkspace(s.ws, "publish-local.mjs");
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
    const { s, clock } = await packed({ packages });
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
    assert.equal(
      existsSync(join(s.ws.root, ".publish", "publish-record.json")),
      false,
    );
    assert.ok(
      lines.some((line) => /^Done: staged 11 version\(s\)\./.test(line)),
    );
    assert.ok(
      lines.some(
        (line) =>
          line.includes("Staged Packages") &&
          line.includes("pnpm stage approve"),
      ),
    );
    const [list] = calls(s, "stage", "list");
    assert.deepEqual(list.args, [
      "stage",
      "list",
      "--json",
      "--ignore-pnpmfile",
      "--registry",
      `${s.registry.url.replace(/\/+$/, "")}/`,
    ]);
    assert.ok(list.npmrc.includes("_authToken="));
    noToken(s, lines);
  });

  it("names every version that was staged before the run, compares it with the build, and stages the rest after the gap", async () => {
    const { s, clock } = await packed();
    const entries = Object.fromEntries(
      manifestOf(s).packages.map((entry) => [entry.name, entry]),
    );
    const preset = [
      {
        name: BUTTON,
        version: "1.1.0",
        integrity: "sha512-wrong",
        stagedAt: new Date(Date.now() - 100_000).toISOString(),
      },
      { name: CARD, version: "2.0.0", integrity: entries[CARD].integrity },
    ];
    const { lines, error } = await run(s, clock, STAGE, {
      env: { STUB_STAGE_PRESET: JSON.stringify(preset) },
    });
    assert.equal(error, undefined);
    assert.deepEqual(names(s), [CORE]);
    assert.equal(lines.filter((line) => line === BEFORE).length, 2);
    assert.ok(
      lines.some((line) =>
        line.includes(
          `${BUTTON}@1.1.0: its integrity DIFFERS from this run's build`,
        ),
      ),
    );
    assert.ok(
      lines.some((line) =>
        line.includes(
          `${CARD}@2.0.0: its integrity is the one of this run's build`,
        ),
      ),
    );
    assert.equal(clock.sleeps.length, 1);
    assert.ok(clock.sleeps[0].ms >= 510_000 && clock.sleeps[0].ms <= 520_000);
  });

  it("does not end with 'nothing was left' when versions were staged before: it names them", async () => {
    const { s, clock } = await packed();
    const preset = manifestOf(s).packages.map(({ name, version }) => ({
      name,
      version,
    }));
    const { lines, error } = await run(s, clock, STAGE, {
      env: { STUB_STAGE_PRESET: JSON.stringify(preset) },
    });
    assert.equal(error, undefined);
    assert.equal(calls(s, "stage", "publish").length, 0);
    assert.equal(lines.includes("Done: nothing was left to stage."), false);
    assert.ok(
      lines.includes("Done: this run staged nothing new. No tag was created."),
    );
    assert.equal(
      lines.filter((line) =>
        line.includes("the staged list gives no integrity"),
      ).length,
      6,
    );
  });

  it("says 'nothing was left to stage' when everything is out already", async () => {
    const published = { [CORE]: { "1.0.0": LONG_AGO } };
    const { s, clock } = await packed({
      packages: [{ name: "core" }],
      published,
    });
    const { lines, error } = await run(s, clock);
    assert.equal(error, undefined);
    assert.ok(lines.includes("Done: nothing was left to stage."));
  });

  it("resumes after a failure: stages what is left after the gap and never stages a version twice", async () => {
    const { s, clock } = await packed();
    const first = await run(s, clock, STAGE, {
      env: { STUB_FAIL_PUBLISH: CARD },
    });
    assert.match(
      first.error?.message ?? "",
      /^Command failed: pnpm stage publish/,
    );
    assert.deepEqual(names(s), [CORE, BUTTON]);
    const second = await run(s, clock);
    assert.equal(second.error, undefined);
    assert.deepEqual(names(s), [CORE, BUTTON, CARD]);
    assert.ok(clock.sleeps[0].ms >= 619_000 && clock.sleeps[0].ms <= 620_000);
  });
});

describe("the gap when the staged list gives no time", () => {
  it("counts the newest staging as now, so the run waits the full gap before its first staging", async () => {
    const { s, clock } = await packed();
    const preset = [{ name: BUTTON, version: "1.1.0" }];
    const { error } = await run(s, clock, STAGE, {
      env: { STUB_STAGE_PRESET: JSON.stringify(preset) },
    });
    assert.equal(error, undefined);
    assert.deepEqual(names(s), [CORE, CARD]);
    assert.equal(clock.sleeps.length, 1);
    assert.equal(clock.sleeps[0].stagedBefore, 0);
    assert.ok(clock.sleeps[0].ms >= 619_000 && clock.sleeps[0].ms <= 620_000);
  });

  it("does the same on a resumed run whose earlier stagings carry no time", async () => {
    const { s, clock } = await packed();
    const failing = { STUB_FAIL_PUBLISH: CARD, STUB_STAGE_NO_TIME: "1" };
    await run(s, clock, STAGE, { env: failing });
    const { error } = await run(s, clock, STAGE, {
      env: { STUB_STAGE_NO_TIME: "1" },
    });
    assert.equal(error, undefined);
    assert.deepEqual(names(s), [CORE, BUTTON, CARD]);
    assert.equal(clock.sleeps[0].stagedBefore, 2);
    assert.ok(clock.sleeps[0].ms >= 619_000);
  });
});

describe("a staged list that cannot be read", () => {
  const BAD_ANSWERS = [
    "",
    "not json",
    "{}",
    '{"staged":"yes"}',
    '[{"version":"1.0.0"}]',
    "[1]",
  ];
  BAD_ANSWERS.forEach((raw) => {
    it(`stops the run before anything is staged: ${JSON.stringify(raw)}`, async () => {
      const { s, clock } = await packed({ packages: [{ name: "core" }] });
      const { error } = await run(s, clock, STAGE, {
        env: { STUB_STAGE_LIST_RAW: raw },
      });
      assert.match(
        error?.message ?? "",
        /list of staged versions could not be read/,
      );
      assert.deepEqual(s.stub.readStaged(), []);
    });
  });

  it("stops when the list command itself fails", async () => {
    const { s, clock } = await packed({ packages: [{ name: "core" }] });
    const { error } = await run(s, clock, STAGE, {
      env: { STUB_STAGE_LIST_FAIL: "1" },
    });
    assert.match(error?.message ?? "", /^Command failed: pnpm stage list/);
    assert.deepEqual(s.stub.readStaged(), []);
  });

  it("reads the list under a wrapping key, and an empty list as nothing staged", async () => {
    const { s, clock } = await packed({ packages: [{ name: "core" }] });
    const { error } = await run(s, clock, STAGE, {
      env: { STUB_STAGE_LIST_RAW: '{"staged":[]}' },
    });
    assert.equal(error, undefined);
    assert.equal(s.stub.readStaged().length, 1);
  });
});

describe("a staging run without a token, and a dry run", () => {
  it("stops a real run before asking anything", async () => {
    const { s, clock } = await packed();
    const before = s.stub.readCalls().length;
    const { error } = await run(s, clock, STAGE, {
      env: { NPM_TOKEN: undefined },
    });
    assert.match(error?.message ?? "", /^No npmjs token/);
    assert.equal(s.stub.readCalls().length, before);
  });

  it("prints the plan as 'stage' and sends nothing, asking only for the staged list", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const { lines, error } = await run(s, virtualClock(s), {
      ...STAGE,
      dryRun: true,
    });
    assert.equal(error, undefined);
    assert.ok(lines.some((line) => /version\(s\) to stage \(/.test(line)));
    assert.ok(lines.includes("Dry run: nothing staged, nothing tagged."));
    assert.deepEqual(
      s.stub.readCalls().map((call) => call.args.slice(0, 2).join(" ")),
      ["stage list"],
    );
    assert.equal(existsSync(join(s.ws.root, ".publish", "pack")), false);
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
    assert.ok(
      lines.some((line) => /Dry run, warning: no npm token/.test(line)),
    );
    assert.deepEqual(s.stub.readCalls(), []);
  });
});
