import assert from "node:assert/strict";
import {
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import {
  git,
  importFromWorkspace,
  loadModule,
  makeWorkspace,
  packageName,
} from "./test-support.mjs";

const { readmeSummary, withDocsLine } = await loadModule("prepare-publish.mjs");

const REGISTRY = "https://registry.example.test";
const A = { name: "a" };
const B = { name: "b" };

const workspace = async () => {
  const ws = makeWorkspace({ packages: [A, B], registry: REGISTRY });
  const prepare = await importFromWorkspace(ws, "prepare-publish.mjs");
  const read = (...parts) => readFileSync(join(ws.root, ...parts), "utf8");
  return { ws, prepare, read };
};

test("readmeSummary is the first prose paragraph after the title, on one line", () => {
  const readme =
    "# Title\n\n```sh\nnpm i x\n```\n\n- a list\n\nThe card\nshows things.\n\nMore.\n";
  assert.equal(readmeSummary(readme), "The card shows things.");
  assert.equal(readmeSummary("# Only a title\n"), "");
  assert.equal(
    readmeSummary("# T\n\nDocs: https://x.test\n\nReal text.\n"),
    "Real text.",
  );
});

test("withDocsLine adds one Docs paragraph after the summary, outside code, once", () => {
  const readme = "# T\n\nSummary here.\n\n## Usage\n\nUse it.\n";
  const linked = withDocsLine(readme, "https://x.test/a/b/c");
  assert.equal(
    linked,
    "# T\n\nSummary here.\n\nDocs: https://x.test/a/b/c\n\n## Usage\n\nUse it.\n",
  );
  assert.equal(withDocsLine(linked, "https://other.test"), linked);
  const fenced =
    "# T\n\n```sh\nnpm i\n\nmore\n```\n\nAfter the code.\n\nMore.\n";
  assert.equal(
    withDocsLine(fenced, "https://x.test/p"),
    "# T\n\n```sh\nnpm i\n\nmore\n```\n\nAfter the code.\n\nDocs: https://x.test/p\n\nMore.\n",
  );
});

test("prepareForPublish rewrites only the named packages and restorePrepared puts every byte back", async () => {
  const { ws, prepare, read } = await workspace();
  const before = {
    manifest: read("packages/atoms/a/package.json"),
    readme: read("packages/atoms/a/README.md"),
    otherManifest: read("packages/atoms/b/package.json"),
  };
  assert.equal(prepare.prepareForPublish(ws.root, [packageName(A)]), 2);
  const manifest = JSON.parse(read("packages/atoms/a/package.json"));
  assert.equal(manifest.description, "The a component, for tests.");
  assert.equal(manifest.homepage, "https://docs.example.test/acme/atoms/a");
  assert.match(
    read("packages/atoms/a/README.md"),
    /The a component, for tests\.\n\nDocs: https:\/\/docs\.example\.test\/acme\/atoms\/a\n/,
  );
  assert.equal(read("packages/atoms/b/package.json"), before.otherManifest);
  assert.equal(prepare.hasPreparedState(ws.root), true);

  assert.equal(prepare.restorePrepared(ws.root), 2);
  assert.equal(read("packages/atoms/a/package.json"), before.manifest);
  assert.equal(read("packages/atoms/a/README.md"), before.readme);
  assert.equal(prepare.hasPreparedState(ws.root), false);
  assert.equal(git(ws.root, "status", "--porcelain"), "");
  assert.equal(prepare.restorePrepared(ws.root), 0);
});

test("prepareForPublish refuses to run over a state an earlier run left, and names the restore command", async () => {
  const { ws, prepare } = await workspace();
  prepare.prepareForPublish(ws.root, [packageName(A)]);
  assert.throws(
    () => prepare.prepareForPublish(ws.root, [packageName(B)]),
    new RegExp(prepare.RESTORE_COMMAND.replaceAll(".", "\\.")),
  );
});

test("an invalid BHT_DOCS_SITE_URL stops prepareForPublish before any file is written", async () => {
  const { ws, prepare, read } = await workspace();
  const before = read("packages/atoms/a/package.json");
  const original = process.env.BHT_DOCS_SITE_URL;
  process.env.BHT_DOCS_SITE_URL = "http://not-https.test";
  try {
    assert.throws(
      () => prepare.prepareForPublish(ws.root, [packageName(A)]),
      /BHT_DOCS_SITE_URL/,
    );
  } finally {
    if (original === undefined) delete process.env.BHT_DOCS_SITE_URL;
    else process.env.BHT_DOCS_SITE_URL = original;
  }
  assert.equal(read("packages/atoms/a/package.json"), before);
  assert.equal(prepare.hasPreparedState(ws.root), false);
});

test("restorePrepared writes only package.json and README.md files inside the repository, whatever the state names", async () => {
  const { ws, prepare, read } = await workspace();
  const outside = join(dirname(ws.root), "outside", "package.json");
  mkdirSync(dirname(outside), { recursive: true });
  writeFileSync(outside, "untouched");
  mkdirSync(join(ws.root, ".publish"), { recursive: true });
  writeFileSync(
    join(ws.root, prepare.STATE_FILE),
    JSON.stringify({
      originals: {
        "../outside/package.json": "planted",
        "scripts/publish/publish-run.mjs": "planted",
        "packages/atoms/a/README.md": "# restored\n",
        "/etc/hosts": "planted",
      },
    }),
  );
  assert.equal(prepare.restorePrepared(ws.root), 1);
  assert.equal(read("packages/atoms/a/README.md"), "# restored\n");
  assert.equal(readFileSync(outside, "utf8"), "untouched");
  assert.notEqual(read("scripts/publish/publish-run.mjs"), "planted");
});

test("prepareForPublish reads only the folders it is given, and stops before a write when one of them has a linked README", async () => {
  const { ws, prepare, read } = await workspace();
  const outside = join(dirname(ws.root), "outside.md");
  writeFileSync(outside, "# outside\n\nOutside text.\n");
  const readmeB = join(ws.dirs.get(packageName(B)), "README.md");
  rmSync(readmeB);
  symlinkSync(outside, readmeB);
  // B's link is not in the folders asked for, so it is never read.
  assert.equal(
    prepare.prepareForPublish(ws.root, [packageName(A)], ws.dirs),
    2,
  );
  prepare.restorePrepared(ws.root);
  // Asked for, it stops, and writes nothing.
  assert.throws(
    () => prepare.prepareForPublish(ws.root, [packageName(B)], ws.dirs),
    /symbolic link/,
  );
  assert.equal(prepare.hasPreparedState(ws.root), false);
  assert.equal(readFileSync(outside, "utf8"), "# outside\n\nOutside text.\n");
  assert.equal(
    read("packages/atoms/a/package.json").includes("description"),
    false,
  );
});
