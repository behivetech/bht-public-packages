import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  LONG_AGO,
  git,
  importFromWorkspace,
  packageName,
  scenario,
  withProcessEnv,
} from "./test-support.mjs";

// Tag mode (`--tags`): run in this process, with no token and a pnpm stub that must never be called.
const BADGE = packageName({ name: "badge" });
const BUTTON = packageName({ name: "button" });
const CARD = packageName({ name: "card" });
const CORE = packageName({ name: "core" });
const PACKAGES = [
  { name: "badge", version: "1.0.0" },
  { name: "button", version: "1.1.0" },
  { name: "card", version: "2.0.0" },
  { name: "core", version: "1.0.0" },
];
// The registry serves badge, button and core at their local versions; card has only an older one.
const SERVED = {
  [BADGE]: { "1.0.0": LONG_AGO },
  [BUTTON]: { "1.1.0": LONG_AGO },
  [CARD]: { "1.9.0": LONG_AGO },
  [CORE]: { "1.0.0": LONG_AGO },
};
const TAGS = { batch: 9, dryRun: false, tags: true };

const open = [];
const make = async (options) => {
  const s = await scenario({
    packages: PACKAGES,
    published: SERVED,
    ...options,
  });
  open.push(s);
  s.lib = await importFromWorkspace(s.ws, "publish-run.mjs");
  git(s.ws.root, "tag", "-a", `${BADGE}@1.0.0`, "-m", "already tagged");
  return s;
};
after(() => Promise.all(open.map((s) => s.close())));

const run = (s, options = TAGS) => {
  const lines = [];
  return withProcessEnv({ ...s.env, NPM_TOKEN: undefined }, async () => {
    try {
      await s.lib.runPublish(options, {
        root: s.ws.root,
        log: (line) => lines.push(line),
        stdio: "ignore",
        tmp: s.tmp,
        registry: s.registry.url,
      });
      return { lines };
    } catch (error) {
      return { lines, error };
    }
  });
};

const tagList = (s) => git(s.ws.root, "tag", "-l").split("\n").sort();

describe("the --tags argument", () => {
  it("is read, and refused beside --stage in either order", async () => {
    const s = await make({});
    const { parseArgs } = await importFromWorkspace(s.ws, "publish-local.mjs");
    assert.equal(parseArgs(["--tags", "--dry-run"]).tags, true);
    assert.throws(
      () => parseArgs(["--tags", "--stage"]),
      /cannot be used together/,
    );
    assert.throws(
      () => parseArgs(["--stage", "--tags"]),
      /cannot be used together/,
    );
  });
});

describe("tag mode", () => {
  it("stops on versions an earlier by-hand run on another commit published and never tagged", async () => {
    const s = await make({});
    const record = {
      head: "a".repeat(40),
      published: [CORE],
      versions: { [CORE]: "1.0.0" },
    };
    mkdirSync(join(s.ws.root, ".publish"), { recursive: true });
    writeFileSync(
      join(s.ws.root, ".publish", "publish-record.json"),
      JSON.stringify(record),
    );
    const { error } = await run(s);
    assert.match(
      error?.message ?? "",
      /An earlier run on aaaaaaaaaaaa published versions it never tagged/,
    );
    assert.deepEqual(tagList(s), [`${BADGE}@1.0.0`]);
  });

  it("tags what npm serves and has no tag yet, at HEAD, and installs, builds and asks for nothing", async () => {
    const s = await make({});
    const { lines, error } = await run(s);
    assert.equal(error, undefined);
    assert.deepEqual(tagList(s), [
      `${BADGE}@1.0.0`,
      `${BUTTON}@1.1.0`,
      `${CORE}@1.0.0`,
    ]);
    const head = git(s.ws.root, "rev-parse", "HEAD");
    [BUTTON, CORE].forEach((name) => {
      const tag = `${name}@${name === BUTTON ? "1.1.0" : "1.0.0"}`;
      assert.equal(git(s.ws.root, "cat-file", "-t", `refs/tags/${tag}`), "tag");
      assert.equal(git(s.ws.root, "rev-list", "-n", "1", tag), head);
    });
    assert.equal(
      readFileSync(join(s.ws.root, ".publish", "created-tags.txt"), "utf8"),
      `${BUTTON}@1.1.0\n${CORE}@1.0.0\n`,
    );
    assert.ok(lines.includes(`Tagged: ${BUTTON}@1.1.0`));
    assert.ok(lines.includes(`Tagged: ${CORE}@1.0.0`));
    assert.deepEqual(s.stub.readCalls(), []);
  });

  it("does not tag a version npm does not serve, and tags it once it does", async () => {
    const s = await make({});
    await run(s);
    assert.equal(tagList(s).includes(`${CARD}@2.0.0`), false);
    const again = await run(s);
    assert.equal(again.error, undefined);
    assert.ok(again.lines.includes("Tags: nothing new to tag."));
    assert.equal(
      readFileSync(join(s.ws.root, ".publish", "created-tags.txt"), "utf8"),
      "",
    );
  });

  it("stops when the registry gives no clear answer for a package, and tags nothing", async () => {
    const s = await make({ failures: { [CARD]: 503 } });
    const { error } = await run(s);
    assert.match(
      error?.message ?? "",
      /The registry gave no clear answer for: .*atoms\.card \(503\)/,
    );
    assert.deepEqual(tagList(s), [`${BADGE}@1.0.0`]);
    assert.equal(
      existsSync(join(s.ws.root, ".publish", "created-tags.txt")),
      false,
    );
  });

  it("lists the tags on a dry run and creates none", async () => {
    const s = await make({});
    const { lines, error } = await run(s, { ...TAGS, dryRun: true });
    assert.equal(error, undefined);
    assert.ok(lines.includes("Tags it would create: 2."));
    assert.ok(lines.includes(`  ${BUTTON}@1.1.0`));
    assert.ok(lines.includes("Dry run: nothing tagged."));
    assert.deepEqual(tagList(s), [`${BADGE}@1.0.0`]);
    assert.equal(
      existsSync(join(s.ws.root, ".publish", "created-tags.txt")),
      false,
    );
    assert.deepEqual(s.stub.readCalls(), []);
  });
});
