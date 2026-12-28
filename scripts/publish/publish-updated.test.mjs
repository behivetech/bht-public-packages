import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  LONG_AGO,
  TOKEN,
  git,
  importFromWorkspace,
  packageName,
  runEntry,
  scenario,
  startEntry,
} from "./test-support.mjs";

// The three versions npm lacks, in an order that is not the folder order: card needs button, button needs core.
const CORE = packageName({ name: "core" });
const BUTTON = packageName({ name: "button" });
const CARD = packageName({ name: "card" });
const BADGE = packageName({ name: "badge" });
const PACKAGES = [
  { name: "badge", version: "1.0.0" },
  { name: "button", version: "1.1.0", dependencies: [CORE] },
  { name: "card", version: "2.0.0", dependencies: [BUTTON] },
  { name: "core", version: "1.0.0" },
];
// core was never published; button and card have older versions; badge is current.
const PUBLISHED = {
  [BADGE]: { "1.0.0": LONG_AGO },
  [BUTTON]: { "1.0.0": LONG_AGO },
  [CARD]: { "1.9.0": LONG_AGO },
};
const SHORT = (name) => name.split("/")[1];

const open = [];
const make = async (options = {}) => {
  const s = await scenario({
    packages: PACKAGES,
    published: PUBLISHED,
    ...options,
  });
  open.push(s);
  return s;
};
after(() => Promise.all(open.map((s) => s.close())));

const leftovers = (s) =>
  readdirSync(s.tmp).filter((name) => name.startsWith("bht-publish-"));
const publishes = (s) =>
  s.stub.readCalls().filter((call) => call.args[0] === "publish");
const status = (s) => git(s.ws.root, "status", "--porcelain");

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
      ["install", "-r", "publish", "publish", "publish"],
    );
    assert.deepEqual(calls[0].args, ["install", "--frozen-lockfile"]);
    assert.deepEqual(calls[1].args, [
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
    assert.equal(new Set(calls.map((call) => call.userconfig)).size, 2);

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

describe("a run that must not start", () => {
  const stopsInOneLine = (result, pattern) => {
    assert.equal(result.code, 1, result.output);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr.trim().split("\n").length, 1, result.stderr);
    assert.match(result.stderr, pattern);
  };

  it("stops in one line when the checkout is dirty, before it asks the registry or builds", async () => {
    const s = await make();
    writeFileSync(join(s.ws.root, "README.md"), "changed\n");
    const result = await runEntry(s.ws, [], { ...s.env, NPM_TOKEN: TOKEN });
    stopsInOneLine(
      result,
      /^The checkout is not clean; commit or stash first\.\n$/,
    );
    assert.deepEqual(s.stub.readCalls(), []);
    assert.deepEqual(s.registry.requests, []);
  });

  it("stops in one line when HEAD is not origin/main", async () => {
    const s = await make();
    writeFileSync(join(s.ws.root, "extra.txt"), "x\n");
    git(s.ws.root, "add", "-A");
    git(s.ws.root, "commit", "--quiet", "-m", "local only");
    const result = await runEntry(s.ws, [], { ...s.env, NPM_TOKEN: TOKEN });
    stopsInOneLine(
      result,
      /^HEAD is not origin\/main; check out an up-to-date main\.\n$/,
    );
    assert.deepEqual(s.stub.readCalls(), []);
  });

  it("stops when a .npmrc exists at the root or in a package, even on a dry run", async () => {
    const root = await make();
    writeFileSync(join(root.ws.root, ".npmrc"), "//x/:_authToken=other\n");
    stopsInOneLine(
      await runEntry(root.ws, ["--dry-run"], root.env),
      /A \.npmrc exists at \.npmrc;/,
    );

    const pkg = await make();
    writeFileSync(join(pkg.ws.dirs.get(CARD), ".npmrc"), "x=1\n");
    stopsInOneLine(
      await runEntry(pkg.ws, [], { ...pkg.env, NPM_TOKEN: TOKEN }),
      /A \.npmrc exists at packages\/atoms\/card\/\.npmrc;/,
    );
    assert.deepEqual(pkg.stub.readCalls(), []);
  });

  it("stops and names the restore command after a run that was killed with files rewritten, and the command works", async () => {
    const s = await make();
    const prepare = await importFromWorkspace(s.ws, "prepare-publish.mjs");
    prepare.prepareForPublish(s.ws.root, [CARD]);
    const result = await runEntry(s.ws, [], { ...s.env, NPM_TOKEN: TOKEN });
    stopsInOneLine(
      result,
      /put them back with: node scripts\/publish\/prepare-publish\.mjs --restore\n$/,
    );
    assert.notEqual(status(s), "");

    execFileSync(
      process.execPath,
      ["scripts/publish/prepare-publish.mjs", "--restore"],
      {
        cwd: s.ws.root,
        stdio: "ignore",
      },
    );
    assert.equal(status(s), "");
    const again = await runEntry(s.ws, ["--dry-run"], s.env);
    assert.equal(again.code, 0, again.output);
    assert.match(again.stdout, /3 version\(s\) to publish/);
  });

  it("stops on a registry answer that is not clear, and publishes nothing", async () => {
    const s = await make({ failures: { [BUTTON]: 500 } });
    const result = await runEntry(s.ws, [], { ...s.env, NPM_TOKEN: TOKEN });
    stopsInOneLine(
      result,
      /The registry gave no clear answer for: .*atoms\.button \(500\)/,
    );
    assert.deepEqual(s.stub.readCalls(), []);
  });
});

describe("a run that ends early", () => {
  it("removes the npmrc, restores the files and keeps the token out of everything when a publish fails", async () => {
    const s = await make();
    const result = await runEntry(s.ws, [], {
      ...s.env,
      NPM_TOKEN: TOKEN,
      STUB_FAIL_PUBLISH: CARD,
    });
    assert.equal(result.code, 1);
    // The stub's own complaint comes first; the run adds one line of its own.
    const own = result.stderr
      .split("\n")
      .filter((line) => line && !line.startsWith("stub pnpm"));
    assert.equal(own.length, 1, result.stderr);
    assert.match(own[0], /^Command failed: pnpm publish/);
    assert.deepEqual(
      s.stub.readPublished().map((entry) => entry.name),
      [CORE, BUTTON],
    );
    assert.equal(status(s), "");
    assert.deepEqual(leftovers(s), []);
    assert.equal(result.output.includes(TOKEN), false);
    s.stub
      .readCalls()
      .forEach((call) =>
        assert.equal(JSON.stringify(call.env).includes(TOKEN), false),
      );
    // No tag for a run that did not finish: the next run tags what it published.
    assert.equal(git(s.ws.root, "tag", "-l"), "");
  });

  for (const [signal, code] of [
    ["SIGINT", 130],
    ["SIGTERM", 143],
  ]) {
    it(`removes the npmrc and restores the files on ${signal}, once the running publish returns`, async () => {
      const s = await make();
      const run = startEntry(s.ws, [], {
        ...s.env,
        NPM_TOKEN: TOKEN,
        STUB_PUBLISH_DELAY_MS: "1200",
      });
      // The stub logs a publish call before it sleeps: the token file exists now.
      while (publishes(s).length === 0)
        await new Promise((done) => setTimeout(done, 20));
      assert.equal(publishes(s)[0].npmrc.includes(TOKEN), true);
      run.child.kill(signal);
      const result = await run.done;
      assert.equal(result.code, code, result.output);
      assert.equal(status(s), "");
      assert.deepEqual(leftovers(s), []);
      assert.equal(result.output.includes(TOKEN), false);
      s.stub
        .readCalls()
        .forEach((call) =>
          assert.equal(JSON.stringify(call.env).includes(TOKEN), false),
        );
      assert.ok(s.stub.readPublished().length < 3);
    });
  }
});

describe("a run that is killed outright", () => {
  it("leaves the rewritten files and a stale npmrc, and the next run cleans the one and names the restore command for the other", async () => {
    const s = await make();
    const run = startEntry(s.ws, [], {
      ...s.env,
      NPM_TOKEN: TOKEN,
      STUB_PUBLISH_DELAY_MS: "1000",
    });
    while (publishes(s).length === 0)
      await new Promise((done) => setTimeout(done, 20));
    run.child.kill("SIGKILL");
    await run.done;
    // The stub it started finishes on its own; wait for it before the next run asks the registry.
    await new Promise((done) => setTimeout(done, 1300));
    assert.equal(leftovers(s).length, 1);
    assert.notEqual(status(s), "");

    const next = await runEntry(s.ws, [], { ...s.env, NPM_TOKEN: TOKEN });
    assert.equal(next.code, 1);
    assert.equal(next.stdout, "");
    assert.equal(next.stderr.trim().split("\n").length, 1, next.stderr);
    assert.match(
      next.stderr,
      /put them back with: node scripts\/publish\/prepare-publish\.mjs --restore/,
    );
    assert.deepEqual(leftovers(s), []);

    execFileSync(
      process.execPath,
      ["scripts/publish/prepare-publish.mjs", "--restore"],
      {
        cwd: s.ws.root,
        stdio: "ignore",
      },
    );
    assert.equal(status(s), "");
  });
});
