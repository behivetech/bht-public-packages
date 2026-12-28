import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createTags,
  gitTags,
  npmrcToken,
  parseArgs,
  runRecord,
  tagsToCreate,
  takeToken,
} from "./publish-local.mjs";

test("parseArgs defaults, flags and refusals", () => {
  assert.deepEqual(parseArgs([]), { batch: 9, dryRun: false });
  assert.deepEqual(parseArgs(["--batch", "5", "--dry-run"]), {
    batch: 5,
    dryRun: true,
  });
  assert.throws(() => parseArgs(["--no-dispatch"]), /Unknown argument/);
  assert.equal(parseArgs(["--batch=3"]).batch, 3);
  assert.throws(() => parseArgs(["--batch", "10"]), /1 to 9/);
  assert.throws(() => parseArgs(["--batch", "x"]), /1 to 9/);
  assert.throws(() => parseArgs(["--gap", "1"]), /Unknown argument/);
});

test("tagsToCreate tags only the published versions npm serves that have no tag, in the changesets format", () => {
  const packages = [
    { name: "@behivetech/atoms.button", version: "1.2.0" },
    { name: "@behivetech/atoms.card", version: "1.1.0" },
    { name: "@behivetech/atoms.badge", version: "0.3.0" },
    { name: "@behivetech/atoms.chip", version: "2.0.0" },
  ];
  const onRegistry = new Set([
    "@behivetech/atoms.button",
    "@behivetech/atoms.card",
    "@behivetech/atoms.chip",
  ]);
  const existing = new Set(["@behivetech/atoms.card@1.1.0"]);
  assert.deepEqual(tagsToCreate(packages, onRegistry, existing), [
    "@behivetech/atoms.button@1.2.0",
    "@behivetech/atoms.chip@2.0.0",
  ]);
  assert.deepEqual(tagsToCreate(packages, new Set(), existing), []);
});

test("npmrcToken reads the registry's token line and never a variable reference", () => {
  const host = "registry.npmjs.org";
  assert.equal(
    npmrcToken(
      `registry=https://registry.npmjs.org/\n//npm.pkg.github.com/:_authToken=other\n//registry.npmjs.org/:_authToken=abc123\n`,
      host,
    ),
    "abc123",
  );
  assert.equal(
    npmrcToken("  //registry.npmjs.org/:_authToken = x \r\n", host),
    "x",
  );
  assert.equal(npmrcToken("//registry.npmjs.org/:_authToken=a=b", host), "a=b");
  assert.equal(
    npmrcToken("//registry.npmjs.org/:_authToken= x \r\n", host),
    "x",
  );
  assert.equal(
    npmrcToken("//registry.npmjs.org/:_authToken=${NPM_TOKEN}", host),
    undefined,
  );
  assert.equal(
    npmrcToken("//registry.npmjs.org/:_authToken=", host),
    undefined,
  );
  assert.equal(npmrcToken("", host), undefined);
});

test("runRecord keeps an interrupted run's versions on the same commit, and starts over on another", () => {
  const known = new Set(["@a/x", "@a/u", "@a/y"]);
  const first = runRecord(
    undefined,
    "abc",
    { published: ["@a/x", "@a/u"] },
    known,
  );
  assert.deepEqual(first, { head: "abc", published: ["@a/x", "@a/u"] });
  const resumed = runRecord(
    first,
    "abc",
    { published: ["@a/y", "@a/x"] },
    known,
  );
  assert.deepEqual(resumed.published, ["@a/x", "@a/u", "@a/y"]);
  assert.deepEqual(runRecord(resumed, "abc", {}, known), resumed);
  assert.deepEqual(runRecord(first, "def", {}, known), {
    head: "def",
    published: [],
  });
});

test("runRecord never trusts the file to name a package: unknown names and bad shapes are dropped", () => {
  const known = new Set(["@a/x"]);
  const planted = {
    head: "abc",
    published: ["@a/x", "@evil/pkg", "v1.0.0; rm -rf", 42],
  };
  assert.deepEqual(runRecord(planted, "abc", {}, known), {
    head: "abc",
    published: ["@a/x"],
  });
  assert.deepEqual(
    runRecord(
      { head: "abc", published: "@a/x" },
      "abc",
      { published: ["@a/x", "@other/y"] },
      known,
    ),
    { head: "abc", published: ["@a/x"] },
  );
});

test("createTags makes annotated tags and keeps them local; nothing for none", () => {
  const calls = [];
  const lines = [];
  const run = (command, args) => calls.push([command, ...args]);
  createTags(["@a/x@1.0.0", "@a/y@2.0.0"], run, (line) => lines.push(line));
  assert.deepEqual(calls, [
    ["git", "tag", "-a", "@a/x@1.0.0", "-m", "@a/x@1.0.0"],
    ["git", "tag", "-a", "@a/y@2.0.0", "-m", "@a/y@2.0.0"],
  ]);
  assert.match(lines[0], /git push origin --tags/);
  calls.length = 0;
  createTags([], run, () => {});
  assert.deepEqual(calls, []);
  assert.deepEqual(
    gitTags(() => "@a/x@1.0.0\n@a/y@2.0.0\n"),
    new Set(["@a/x@1.0.0", "@a/y@2.0.0"]),
  );
});

test("takeToken reads the token variable and removes it, so no child inherits it", () => {
  const vars = { NPM_TOKEN: "fake-token", PATH: "/bin" };
  assert.equal(takeToken(vars), "fake-token");
  assert.deepEqual(vars, { PATH: "/bin" });
  assert.equal(takeToken(vars), undefined);
  assert.equal(takeToken({ NPM_TOKEN: "" }), undefined);
});
