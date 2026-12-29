import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { loadModule } from "./test-support.mjs";

const { loadPublicPackages, NPMJS_REGISTRY } = await loadModule(
  "workspace-packages.mjs",
);

const roots = [];
const PUBLIC = { registry: NPMJS_REGISTRY, access: "public" };

/** A repo root from `{ folder: manifest }` and the committed config. */
const fixture = (manifests, config = { scope: "acme" }) => {
  const root = mkdtempSync(join(tmpdir(), "publish-workspace-"));
  roots.push(root);
  const all = { ".": { name: "root", private: true }, ...manifests };
  for (const [folder, manifest] of Object.entries(all)) {
    mkdirSync(join(root, folder), { recursive: true });
    writeFileSync(join(root, folder, "package.json"), JSON.stringify(manifest));
  }
  writeFileSync(join(root, "registry.config.json"), JSON.stringify(config));
  return root;
};

after(() => roots.forEach((root) => rmSync(root, { recursive: true })));

describe("loadPublicPackages", () => {
  it("never names a package outside packages/, whatever its manifest says", () => {
    const root = fixture({
      "packages/styles": { name: "@acme/styles", publishConfig: PUBLIC },
      "packages-local/x": { name: "@acme/x", publishConfig: PUBLIC },
      "apps/web": { name: "@acme/web", publishConfig: PUBLIC },
    });
    const { names, manifests, dirs } = loadPublicPackages(root);

    assert.deepEqual(names, ["@acme/styles"]);
    // Dependency ordering still sees the packages of packages-local/.
    assert.ok(manifests.has("@acme/x"));
    assert.ok(dirs.has("@acme/x"));
  });

  it("uses npmjs and nothing else: a committed config naming another registry stops the run", () => {
    const root = fixture(
      { "packages/styles": { name: "@acme/styles", publishConfig: PUBLIC } },
      { scope: "acme", npmRegistry: "https://registry.example.test" },
    );
    assert.throws(() => loadPublicPackages(root), /npmRegistry must be/);
    assert.equal(
      loadPublicPackages(root, "https://registry.example.test").registry,
      "https://registry.example.test",
    );
  });

  it("refuses a name outside the registry's scope", () => {
    const root = fixture({
      "packages/styles": { name: "@other/styles", publishConfig: PUBLIC },
    });
    assert.throws(() => loadPublicPackages(root), /not in the @acme\/ scope/);
  });

  it("refuses two packages with one name rather than let one replace the other", () => {
    const root = fixture({
      "packages/a": { name: "@acme/same", publishConfig: PUBLIC },
      "packages/b": { name: "@acme/same", publishConfig: PUBLIC },
    });
    assert.throws(() => loadPublicPackages(root), /Two packages are named/);
  });
});
