import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import {
  LONG_AGO,
  TOKEN,
  git,
  packageName,
  runEntry,
} from "./test-support.mjs";
import {
  BADGE,
  BUTTON,
  CARD,
  CORE,
  PUBLISHED,
  SHORT,
  closeAll,
  leftovers,
  make,
  publishes,
  status,
} from "./test-updated-setup.mjs";

after(closeAll);

describe("a dry run", () => {
  it("lists the three unpublished versions in dependency order and publishes nothing", async () => {
    const s = await make();
    const result = await runEntry(s.ws, ["--dry-run"], {
      ...s.env,
      NPM_TOKEN: TOKEN,
    });
    assert.equal(result.code, 0, result.output);
    const lines = result.stdout.split("\n");
    assert.match(
      lines[0],
      /^3 version\(s\) to publish \(1 new package\(s\), 2 update\(s\)\)/,
    );
    const batch = lines.find((line) => line.includes("batch 1"));
    const order = [CORE, BUTTON, CARD].map((name) => batch.indexOf(`${name}@`));
    assert.ok(
      order.every((at) => at > 0),
      batch,
    );
    assert.deepEqual(
      [...order].sort((a, b) => a - b),
      order,
    );
    assert.equal(batch.includes(BADGE), false);
    assert.match(result.stdout, /Dry run: nothing published, nothing tagged\./);
    assert.deepEqual(s.stub.readCalls(), []);
    assert.equal(git(s.ws.root, "tag", "-l"), "");
    assert.equal(existsSync(join(s.ws.root, ".publish")), false);
    assert.equal(result.output.includes(TOKEN), false);
  });

  it("runs from a dirty checkout, with a warning", async () => {
    const s = await make();
    writeFileSync(join(s.ws.root, "README.md"), "changed\n");
    const result = await runEntry(s.ws, ["--dry-run"], s.env);
    assert.equal(result.code, 0, result.output);
    assert.match(result.stdout, /Dry run, warning: The checkout is not clean/);
    assert.match(result.stdout, /3 version\(s\) to publish/);
  });
});

describe("a real run", () => {
  it("builds and publishes exactly the three, in order, each tagged, with the token only in the publish's npmrc", async () => {
    const s = await make();
    for (const name of ["badge", "button", "card", "core"]) {
      const dist = join(s.ws.dirs.get(packageName({ name })), "dist");
      mkdirSync(dist);
      writeFileSync(join(dist, "stale.txt"), "old build");
    }
    const result = await runEntry(s.ws, [], {
      ...s.env,
      NPM_TOKEN: TOKEN,
      BHT_DOCS_SITE_URL: "https://override.example.test",
    });
    assert.equal(result.code, 0, result.output);

    const calls = s.stub.readCalls();
    assert.deepEqual(
      calls.map((call) => call.args[0]),
      ["install", "--ignore-pnpmfile", "publish", "publish", "publish"],
    );
    assert.deepEqual(calls[0].args, [
      "install",
      "--frozen-lockfile",
      "--ignore-pnpmfile",
    ]);
    assert.deepEqual(calls[1].args, [
      "--ignore-pnpmfile",
      "-r",
      "--filter",
      `${CORE}...`,
      "--filter",
      `${BUTTON}...`,
      "--filter",
      `${CARD}...`,
      "run",
      "build",
    ]);
    // The three built packages started from an empty dist; the one that is not built keeps its own.
    assert.deepEqual(calls[1].distBefore, [
      join("packages", "atoms", "badge", "dist"),
    ]);

    assert.deepEqual(
      publishes(s).map((call) => call.name),
      [CORE, BUTTON, CARD],
    );
    publishes(s).forEach((call) => {
      assert.deepEqual(call.args, [
        "publish",
        "--no-git-checks",
        "--ignore-scripts",
        "--ignore-pnpmfile",
        "--access",
        "public",
        "--registry",
        `${s.registry.url}/`,
      ]);
      assert.equal(
        call.cwd.endsWith(`packages/atoms/${SHORT(call.name).split(".")[1]}`),
        true,
      );
      // The token is in the npmrc the publish was pointed at, and nowhere else.
      assert.equal(
        call.npmrc,
        `//${new URL(s.registry.url).host}/:_authToken=${TOKEN}\n`,
      );
      assert.equal(JSON.stringify(call.env).includes(TOKEN), false);
      // The description and homepage were written for the publish.
      assert.equal(
        call.homepage,
        `https://override.example.test/acme/atoms/${call.name.split(".")[1]}`,
      );
      assert.match(call.description, /component, for tests\.$/);
      assert.match(
        call.readme,
        /\nDocs: https:\/\/override\.example\.test\/acme\/atoms\//,
      );
    });
    // Install and build see an empty npm config and no token.
    [calls[0], calls[1]].forEach((call) => {
      assert.equal(call.npmrc, "");
      assert.equal(call.env.NPM_TOKEN, undefined);
      assert.equal(JSON.stringify(call.env).includes(TOKEN), false);
    });
    // One empty config for install and build, and a folder of its own for each publish's token.
    assert.equal(calls[0].userconfig, calls[1].userconfig);
    assert.equal(new Set(calls.map((call) => call.userconfig)).size, 4);
    assert.equal(
      new Set(calls.map((call) => dirname(call.userconfig))).size,
      4,
    );

    // Tagged, files restored, nothing left behind, nothing in the output.
    assert.deepEqual(git(s.ws.root, "tag", "-l").split("\n"), [
      `${BUTTON}@1.1.0`,
      `${CARD}@2.0.0`,
      `${CORE}@1.0.0`,
    ]);
    assert.equal(git(s.ws.root, "cat-file", "-t", `${CORE}@1.0.0`), "tag");
    assert.equal(status(s), "");
    assert.deepEqual(leftovers(s), []);
    assert.equal(result.output.includes(TOKEN), false);
    assert.match(result.stdout, /Done: every version is on npm\./);
    const record = JSON.parse(
      readFileSync(join(s.ws.root, ".publish", "publish-record.json"), "utf8"),
    );
    assert.deepEqual([...record.published].sort(), [BUTTON, CARD, CORE].sort());
  });

  it("takes the token from ~/.npmrc when NPM_TOKEN is not set, and still keeps it out of every child", async () => {
    const s = await make();
    writeFileSync(
      join(s.home, ".npmrc"),
      `//registry.npmjs.org/:_authToken=other\n//${new URL(s.registry.url).host}/:_authToken=${TOKEN}\n`,
    );
    const result = await runEntry(s.ws, [], s.env);
    assert.equal(result.code, 0, result.output);
    assert.equal(publishes(s).length, 3);
    s.stub.readCalls().forEach((call) => {
      assert.equal(JSON.stringify(call.env).includes(TOKEN), false);
    });
    assert.equal(publishes(s)[0].npmrc.includes(TOKEN), true);
    assert.equal(result.output.includes(TOKEN), false);
    assert.equal(s.stub.readCalls()[0].npmrc, "");
  });

  it("stops before it installs or builds when there is no token for the registry", async () => {
    const s = await make({
      npmrc: "//registry.npmjs.org/:_authToken=some-other-registry\n",
    });
    const result = await runEntry(s.ws, [], s.env);
    assert.equal(result.code, 1);
    assert.equal(
      result.stderr.trim(),
      "No npmjs token: set NPM_TOKEN, or run `npm login` so ~/.npmrc holds one.",
    );
    assert.deepEqual(s.stub.readCalls(), []);
  });

  it("builds and publishes nothing when every version is already on npm", async () => {
    const s = await make({
      published: {
        [BADGE]: { "1.0.0": LONG_AGO },
        [CORE]: { "1.0.0": LONG_AGO },
        [BUTTON]: { "1.1.0": LONG_AGO },
        [CARD]: { "2.0.0": LONG_AGO },
      },
    });
    const result = await runEntry(s.ws, [], s.env);
    assert.equal(result.code, 0, result.output);
    assert.match(result.stdout, /Done: nothing was left to publish\./);
    assert.deepEqual(s.stub.readCalls(), []);
    assert.equal(git(s.ws.root, "tag", "-l"), "");
  });

  it("resumes after the newest publish: skips what is out and waits until 620 s have passed", async () => {
    const newest = Date.now() - 616 * 1000;
    const s = await make({
      published: {
        ...PUBLISHED,
        [CORE]: { "1.0.0": new Date(newest).toISOString() },
      },
    });
    const result = await runEntry(s.ws, [], { ...s.env, NPM_TOKEN: TOKEN });
    assert.equal(result.code, 0, result.output);
    assert.match(result.stdout, /2 left\. Next batch starts at/);
    const done = s.stub.readPublished();
    assert.deepEqual(
      done.map((entry) => entry.name),
      [BUTTON, CARD],
    );
    done.forEach((entry) =>
      assert.ok(
        entry.at >= newest + 620 * 1000,
        `${entry.name} published early`,
      ),
    );
    // Only what this run published is tagged.
    assert.deepEqual(git(s.ws.root, "tag", "-l").split("\n"), [
      `${BUTTON}@1.1.0`,
      `${CARD}@2.0.0`,
    ]);
  });
});
