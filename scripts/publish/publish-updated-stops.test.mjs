import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  TOKEN,
  git,
  importFromWorkspace,
  runEntry,
  startEntry,
} from "./test-support.mjs";
import {
  CARD,
  BUTTON,
  CORE,
  closeAll,
  leftovers,
  make,
  publishes,
  status,
} from "./test-updated-setup.mjs";

after(closeAll);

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
    // The session folder and the folder of the publish that was running (it held the token).
    assert.equal(leftovers(s).length, 2);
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
