import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  REAL_ENTRY,
  TOKEN,
  loadModule,
  runEntry,
  startEntry,
} from "./test-support.mjs";
import {
  CORE,
  closeAll,
  leftovers,
  make,
  publishes,
} from "./test-updated-setup.mjs";

after(closeAll);

const NO_COMMIT = "0".repeat(40);

const oneLine = (result, pattern) => {
  assert.equal(result.code, 1, result.output);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr.trim().split("\n").length, 1, result.stderr);
  assert.match(result.stderr, pattern);
};

/** Waits until the pnpm stub has been asked to publish (it holds each publish for STUB_PUBLISH_DELAY_MS). */
const untilPublishing = async (s) => {
  while (publishes(s).length === 0) {
    await new Promise((done) => setTimeout(done, 20));
  }
};

describe("what a run refuses to start from", () => {
  it("a .pnpmfile at the root, which pnpm would run while the token exists", async () => {
    const s = await make();
    writeFileSync(join(s.ws.root, ".pnpmfile.cjs"), "module.exports = {};\n");
    for (const args of [[], ["--dry-run"]]) {
      oneLine(
        await runEntry(s.ws, args, { ...s.env, NPM_TOKEN: TOKEN }),
        /A \.pnpmfile\.cjs exists at \.pnpmfile\.cjs;/,
      );
    }
    assert.deepEqual(s.stub.readCalls(), []);
  });

  it("a committed config that names another registry: the command only ever publishes to npmjs", async () => {
    const s = await make();
    const result = await runEntry(
      s.ws,
      ["--dry-run"],
      { ...s.env, NPM_TOKEN: TOKEN },
      REAL_ENTRY,
    );
    oneLine(result, /npmRegistry must be https:\/\/registry\.npmjs\.org/);
    assert.deepEqual(s.registry.requests, []);
    assert.equal(result.output.includes(TOKEN), false);
  });

  it("versions an earlier run on another commit published and never tagged: a real run stops, a dry run warns", async () => {
    const s = await make();
    mkdirSync(join(s.ws.root, ".publish"));
    writeFileSync(
      join(s.ws.root, ".publish", "publish-record.json"),
      JSON.stringify({
        head: NO_COMMIT,
        published: [CORE],
        versions: { [CORE]: "1.0.0" },
      }),
    );
    oneLine(
      await runEntry(s.ws, [], { ...s.env, NPM_TOKEN: TOKEN }),
      new RegExp(
        `An earlier run on 0{12} published versions it never tagged: ${CORE}@1\\.0\\.0`,
      ),
    );
    assert.deepEqual(s.stub.readCalls(), []);
    const dry = await runEntry(s.ws, ["--dry-run"], s.env);
    assert.equal(dry.code, 0, dry.output);
    assert.match(dry.stdout, /Dry run, warning: An earlier run on/);
  });
});

describe("a run that is already going", () => {
  it("is not disturbed by a second run, a dry run included, and keeps its own temporary folder", async () => {
    const s = await make();
    const first = startEntry(s.ws, [], {
      ...s.env,
      NPM_TOKEN: TOKEN,
      STUB_PUBLISH_DELAY_MS: "1200",
    });
    await untilPublishing(s);
    for (const args of [[], ["--dry-run"]]) {
      oneLine(
        await runEntry(s.ws, args, { ...s.env, NPM_TOKEN: TOKEN }),
        /Another publish run holds \.publish\/lock/,
      );
    }
    assert.equal(leftovers(s).length, 1);
    const done = await first.done;
    assert.equal(done.code, 0, done.output);
    assert.equal(s.stub.readPublished().length, 3);
  });
});

describe("a checkout that changes during the run", () => {
  it("stops before the next package when the tree is no longer clean, and publishes nothing more", async () => {
    const s = await make();
    const run = startEntry(s.ws, [], {
      ...s.env,
      NPM_TOKEN: TOKEN,
      STUB_PUBLISH_DELAY_MS: "1200",
    });
    await untilPublishing(s);
    writeFileSync(join(s.ws.root, "synced.txt"), "arrived during the wait\n");
    const result = await run.done;
    assert.equal(result.code, 1, result.output);
    assert.match(
      result.stderr,
      /The checkout is not clean; commit or stash first\. Nothing more was published/,
    );
    assert.equal(s.stub.readPublished().length, 1);
  });
});

describe("assertBuilt", () => {
  it("refuses a name outside the build the run made", async () => {
    const { assertBuilt } = await loadModule("publish-steps.mjs");
    const ctx = { built: new Set(["a"]), label: (name) => `${name}@1.0.0` };
    assertBuilt(ctx, "a");
    assert.throws(
      () => assertBuilt(ctx, "b"),
      /b@1\.0\.0 was not in the build/,
    );
  });
});
