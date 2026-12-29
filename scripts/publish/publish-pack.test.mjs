import assert from "node:assert/strict";
import {
  appendFileSync,
  existsSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  BUTTON,
  CARD,
  CHAIN,
  CORE,
  PACK,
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
import { git, importFromWorkspace } from "./test-support.mjs";
import { readPackageJson } from "./test-tar.mjs";

// `--pack` (build and pack, no token) and what `--stage` does with the folder it made: it checks the folder, and runs nothing else.
after(closeAll);

const manifestPath = (s) =>
  join(s.ws.root, ".publish", "pack", "manifest.json");
const readManifest = (s) => JSON.parse(readFileSync(manifestPath(s), "utf8"));
const editManifest = (s, change) => {
  const manifest = readManifest(s);
  change(manifest);
  writeFileSync(manifestPath(s), JSON.stringify(manifest));
};
const integrityOf = async (s, bytes) =>
  (await importFromWorkspace(s.ws, "pack-folder.mjs")).integrityOf(bytes);

/** A scenario that is packed already, and the clock for the stage run. */
const packed = async () => {
  const s = await make({ packages: CHAIN, published: PUBLISHED });
  const clock = virtualClock(s);
  await pack(s, clock);
  return { s, clock };
};

describe("--pack", () => {
  it("builds and packs each missing version in dependency order, and lists name, version and integrity", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const { lines, error } = await run(s, virtualClock(s), PACK);
    assert.equal(error, undefined);
    const manifest = readManifest(s);
    assert.equal(manifest.commit, git(s.ws.root, "rev-parse", "HEAD"));
    assert.deepEqual(
      manifest.packages.map(({ name, version }) => [name, version]),
      [
        [CORE, "1.0.0"],
        [BUTTON, "1.1.0"],
        [CARD, "2.0.0"],
      ],
    );
    for (const entry of manifest.packages) {
      const bytes = readFileSync(
        join(s.ws.root, ".publish", "pack", entry.file),
      );
      assert.equal(entry.integrity, await integrityOf(s, bytes));
      assert.ok(
        lines.includes(
          `Packed ${entry.name}@${entry.version} ${entry.integrity}`,
        ),
      );
    }
    assert.deepEqual(
      s.stub.readCalls().map((call) => call.args[0]),
      ["install", "--ignore-pnpmfile", "pack", "pack", "pack"],
    );
  });

  it("packs with --ignore-scripts into the pack folder, writes the description first, and puts the files back", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    await run(s, virtualClock(s), PACK);
    const [first] = calls(s, "pack");
    assert.deepEqual(first.args.slice(0, 3), [
      "pack",
      "--ignore-scripts",
      "--ignore-pnpmfile",
    ]);
    assert.equal(first.args[3], "--out");
    assert.ok(first.args[4].startsWith(join(s.ws.root, ".publish", "pack")));
    const tarball = readPackageJson(readFileSync(first.out));
    assert.equal(tarball.description, "The core component, for tests.");
    assert.equal(git(s.ws.root, "status", "--porcelain"), "");
  });

  it("makes no staging, publish or tag, and never hands the token to a command, even when one is set", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const { lines } = await run(s, virtualClock(s), PACK);
    assert.equal(calls(s, "stage").length + calls(s, "publish").length, 0);
    assert.equal(git(s.ws.root, "tag", "-l"), "");
    noToken(s, lines);
    s.stub
      .readCalls()
      .forEach((call) =>
        assert.equal(String(call.npmrc).includes("_authToken"), false),
      );
  });

  it("prints the plan and writes nothing on a dry run", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const { lines, error } = await run(s, virtualClock(s), {
      ...PACK,
      dryRun: true,
    });
    assert.equal(error, undefined);
    assert.ok(lines.includes("3 version(s) to pack:"));
    assert.ok(lines.includes("Dry run: nothing built, packed or written."));
    assert.deepEqual(s.stub.readCalls(), []);
    assert.equal(existsSync(join(s.ws.root, ".publish", "pack")), false);
  });

  it("reads --stage beside the other arguments, and leaves it out without it", async () => {
    const s = await make({ packages: [] });
    const { parseArgs } = await importFromWorkspace(s.ws, "publish-local.mjs");
    assert.equal("stage" in parseArgs([]), false);
    assert.deepEqual(parseArgs(["--stage", "--batch", "3", "--dry-run"]), {
      batch: 3,
      dryRun: true,
      stage: true,
    });
  });

  it("is refused beside --stage and --tags", async () => {
    const s = await make({ packages: [] });
    const { parseArgs } = await importFromWorkspace(s.ws, "publish-local.mjs");
    assert.throws(
      () => parseArgs(["--pack", "--stage"]),
      /cannot be used together/,
    );
    assert.throws(
      () => parseArgs(["--tags", "--pack"]),
      /cannot be used together/,
    );
  });
});

describe("--stage from the pack folder", () => {
  it("stages the tarballs with the exact flags and runs no install, build, pack or package script", async () => {
    const { s, clock } = await packed();
    const before = s.stub.readCalls().length;
    const { lines, error } = await run(s, clock, STAGE);
    assert.equal(error, undefined);
    const ran = s.stub.readCalls().slice(before);
    assert.deepEqual([...new Set(ran.map((call) => call.args[0]))], ["stage"]);
    const stages = calls(s, "stage", "publish");
    assert.deepEqual(
      stages.map((call) => call.name),
      [CORE, BUTTON, CARD],
    );
    const registry = `${s.registry.url.replace(/\/+$/, "")}/`;
    stages.forEach((call) => {
      assert.deepEqual(call.args.slice(0, 2), ["stage", "publish"]);
      assert.equal(
        call.args[2].startsWith(join(s.ws.root, ".publish", "pack")),
        false,
      );
      assert.deepEqual(call.args.slice(3), [
        "--no-git-checks",
        "--ignore-scripts",
        "--ignore-pnpmfile",
        "--access",
        "public",
        "--registry",
        registry,
      ]);
      assert.ok(call.npmrc.includes("_authToken="));
    });
    readManifest(s).packages.forEach((entry) =>
      assert.ok(
        lines.includes(
          `Staging ${entry.name}@${entry.version} ${entry.integrity}`,
        ),
      ),
    );
    assert.deepEqual(s.stub.readPublished(), []);
    noToken(s, lines);
  });

  const BREAKS = [
    [
      "a tarball that no longer matches its integrity",
      (s) =>
        appendFileSync(
          join(s.ws.root, ".publish", "pack", readManifest(s).packages[0].file),
          "x",
        ),
      /does not match the integrity/,
    ],
    [
      "a manifest from another commit",
      (s) => editManifest(s, (m) => (m.commit = "0".repeat(40))),
      /packed from 000000000000/,
    ],
    [
      "a file name that escapes the folder",
      (s) => editManifest(s, (m) => (m.packages[0].file = "../../evil.tgz")),
      /file name or an integrity that is not valid/,
    ],
    [
      "a package that is not a workspace package",
      (s) => editManifest(s, (m) => (m.packages[0].name = "@evil/core")),
      /not a public workspace package/,
    ],
    [
      "a version the workspace does not have",
      (s) => editManifest(s, (m) => (m.packages[0].version = "9.9.9")),
      /but the workspace has/,
    ],
    [
      "a version missing from the manifest",
      (s) => editManifest(s, (m) => m.packages.pop()),
      /Not in the pack manifest/,
    ],
    [
      "a missing manifest",
      (s) => rmSync(manifestPath(s)),
      /manifest\.json is missing/,
    ],
    [
      "a tarball that is a symbolic link",
      (s) => {
        const file = join(
          s.ws.root,
          ".publish",
          "pack",
          readManifest(s).packages[0].file,
        );
        rmSync(file);
        symlinkSync(manifestPath(s), file);
      },
      /symbolic link/,
    ],
  ];
  BREAKS.forEach(([what, spoil, message]) => {
    it(`stops before staging anything on ${what}`, async () => {
      const { s, clock } = await packed();
      spoil(s);
      const { error } = await run(s, clock, STAGE);
      assert.match(error?.message ?? "", message);
      assert.equal(calls(s, "stage", "publish").length, 0);
    });
  });
});
