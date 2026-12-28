import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { after, describe, it } from "node:test";
import { loadModule } from "./test-support.mjs";

const { docsPathOf, registryPackageDirs, workspacePackageDirs } =
  await loadModule("package-dirs.mjs");

const roots = [];

/** A repo root with a package.json in each of the given folders, and a registry config naming the scope. */
const fixture = (folders) => {
  const root = mkdtempSync(join(tmpdir(), "package-dirs-"));
  roots.push(root);

  for (const folder of folders) {
    mkdirSync(join(root, folder), { recursive: true });
    writeFileSync(join(root, folder, "package.json"), "{}");
  }
  writeFileSync(
    join(root, "registry.config.json"),
    JSON.stringify({ scope: "acme" }),
  );

  return root;
};
const found = (root, list) => list(root).map((dir) => relative(root, dir));

after(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

describe("registryPackageDirs", () => {
  it("finds the packages of the component categories, by category then name", () => {
    const root = fixture([
      "packages/molecules/dialog",
      "packages/atoms/card",
      "packages/atoms/badge",
      "packages/icons/check",
    ]);

    assert.deepEqual(found(root, registryPackageDirs), [
      "packages/atoms/badge",
      "packages/atoms/card",
      "packages/icons/check",
      "packages/molecules/dialog",
    ]);
  });

  it("takes no other folder of packages/ for a registry package, and nothing in packages-local/", () => {
    const root = fixture([
      "packages/atoms/card",
      "packages/styles",
      "packages/utils/get-class-name",
      "packages/blocks/core",
      "packages-local/platform/ui",
      "packages-local/tooling/eslint-config",
    ]);

    assert.deepEqual(found(root, registryPackageDirs), ["packages/atoms/card"]);
  });
});

describe("workspacePackageDirs", () => {
  it("finds the registry packages first, then the packages directly under or one folder below packages/, then the local ones", () => {
    const root = fixture([
      "packages-local/platform/ui",
      "packages/blocks/core",
      "packages/atoms/card",
      "packages/styles",
      "packages/tokens",
    ]);

    assert.deepEqual(found(root, workspacePackageDirs), [
      "packages/atoms/card",
      "packages/styles",
      "packages/tokens",
      "packages/blocks/core",
      "packages-local/platform/ui",
    ]);
  });

  it("skips a folder with no package.json", () => {
    const root = fixture(["packages/styles"]);
    mkdirSync(join(root, "packages/empty"), { recursive: true });

    assert.deepEqual(found(root, workspacePackageDirs), ["packages/styles"]);
  });
});

describe("docsPathOf", () => {
  it("is <scope>/<category>/<name> for a registry package, with the scope from registry.config.json", () => {
    const root = fixture(["packages/atoms/card"]);

    assert.equal(
      docsPathOf(root, join(root, "packages/atoms/card")),
      "acme/atoms/card",
    );
  });

  it("is null for a package that has no page: a plain package, a local one", () => {
    const root = fixture(["packages/styles", "packages-local/platform/ui"]);

    for (const folder of [
      "packages/styles",
      "packages/blocks/core",
      "packages/utils/get-class-name",
      "packages-local/platform/ui",
    ]) {
      assert.equal(docsPathOf(root, join(root, folder)), null, folder);
    }
  });
});
