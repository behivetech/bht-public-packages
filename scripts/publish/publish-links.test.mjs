import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { TOKEN, git, importFromWorkspace, runEntry } from "./test-support.mjs";
import { CARD, closeAll, make, status } from "./test-updated-setup.mjs";

// The kind: every file the tool opens or writes inside the checkout goes through one link-refusing helper. Each case
// plants a link in a different place, and every case ends the same way: one line, nothing run, nothing outside touched.

after(closeAll);

const OUTSIDE_TEXT = "text outside the repository\n";
const MANIFEST = (name) =>
  JSON.stringify({ name, version: "9.9.9", license: "MIT" });

/** The planted link and what it must not touch, each case: how to plant it in a scenario. */
const CASES = {
  "a linked README": (s, outside) => {
    const readme = join(s.ws.dirs.get(CARD), "README.md");
    rmSync(readme);
    symlinkSync(outside, readme);
  },
  "a linked package.json": (s, outside) => {
    const manifest = join(s.ws.dirs.get(CARD), "package.json");
    writeFileSync(outside, MANIFEST(CARD));
    rmSync(manifest);
    symlinkSync(outside, manifest);
  },
  "a linked package folder": (s, outside) => {
    const dir = s.ws.dirs.get(CARD);
    rmSync(dir, { recursive: true });
    mkdirSync(dirname(outside), { recursive: true });
    writeFileSync(join(dirname(outside), "package.json"), MANIFEST(CARD));
    symlinkSync(dirname(outside), dir);
  },
  "a linked .publish folder": (s, outside) => {
    symlinkSync(dirname(outside), join(s.ws.root, ".publish"));
  },
};

/** A scenario with the case's link planted (and committed, where git tracks it), and the outside file it points at. */
const planted = async (plant) => {
  const s = await make();
  const outside = join(s.ws.base, "outside", "secret.txt");
  mkdirSync(dirname(outside), { recursive: true });
  writeFileSync(outside, OUTSIDE_TEXT);
  plant(s, outside);
  git(s.ws.root, "add", "-A");
  git(s.ws.root, "commit", "--quiet", "--allow-empty", "-m", "plant");
  git(s.ws.root, "push", "--quiet", "origin", "main");
  return { s, outside };
};

describe("a link anywhere a package file is read or written", () => {
  for (const [label, plant] of Object.entries(CASES)) {
    for (const args of [[], ["--dry-run"]]) {
      it(`${label} stops ${args.length === 0 ? "a real" : "a dry"} run in one line, before anything runs or is written`, async () => {
        const { s, outside } = await planted(plant);
        const before = readFileSync(outside, "utf8");
        const result = await runEntry(s.ws, args, {
          ...s.env,
          NPM_TOKEN: TOKEN,
        });
        assert.equal(result.code, 1, result.output);
        assert.equal(result.stdout, "");
        assert.equal(result.stderr.trim().split("\n").length, 1, result.stderr);
        assert.match(result.stderr, /symbolic link/);
        assert.deepEqual(s.stub.readCalls(), []);
        assert.equal(readFileSync(outside, "utf8"), before);
        assert.equal(result.output.includes(OUTSIDE_TEXT.trim()), false);
        assert.equal(result.output.includes(TOKEN), false);
        assert.equal(existsSync(join(s.ws.root, "dist")), false);
      });
    }
  }

  it("a linked README is not rewritten by a restore, whatever the state file says", async () => {
    const s = await make();
    const outside = join(s.ws.base, "outside.txt");
    writeFileSync(outside, OUTSIDE_TEXT);
    const readme = join(s.ws.dirs.get(CARD), "README.md");
    mkdirSync(join(s.ws.root, ".publish"));
    writeFileSync(
      join(s.ws.root, ".publish", "prepare-state.json"),
      JSON.stringify({
        originals: { "packages/atoms/card/README.md": "overwritten\n" },
      }),
    );
    renameSync(readme, `${readme}.orig`);
    symlinkSync(outside, readme);
    const prepare = await importFromWorkspace(s.ws, "prepare-publish.mjs");
    assert.throws(() => prepare.restorePrepared(s.ws.root), /symbolic link/);
    assert.equal(readFileSync(outside, "utf8"), OUTSIDE_TEXT);
  });

  it("a state file that git tracks stops the run and the restore, and nothing is written through it", async () => {
    const s = await make();
    const readme = join(s.ws.dirs.get(CARD), "README.md");
    const before = readFileSync(readme, "utf8");
    mkdirSync(join(s.ws.root, ".publish"));
    writeFileSync(
      join(s.ws.root, ".publish", "prepare-state.json"),
      JSON.stringify({
        originals: { "packages/atoms/card/README.md": "overwritten\n" },
      }),
    );
    git(s.ws.root, "add", "-f", ".publish/prepare-state.json");
    git(s.ws.root, "commit", "--quiet", "-m", "track the state");
    git(s.ws.root, "push", "--quiet", "origin", "main");
    const result = await runEntry(s.ws, [], { ...s.env, NPM_TOKEN: TOKEN });
    assert.equal(result.code, 1, result.output);
    assert.match(result.stderr, /^git tracks \.publish\/prepare-state\.json;/);
    const prepare = await importFromWorkspace(s.ws, "prepare-publish.mjs");
    assert.throws(() => prepare.restorePrepared(s.ws.root), /git tracks/);
    assert.equal(readFileSync(readme, "utf8"), before);
    assert.equal(status(s), "");
    assert.deepEqual(s.stub.readCalls(), []);
  });
});
