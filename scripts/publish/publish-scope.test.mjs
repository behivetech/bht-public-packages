import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { loadModule } from "./test-support.mjs";

const { loadPublicPackages } = await loadModule("npm-registry.mjs");
const {
  isPublishedFolder,
  publishScopeViolations,
  publishScopeViolationsFromPnpm,
  workspaceFolders,
} = await loadModule("publish-scope.mjs");

const roots = [];
const WORKSPACE = `packages:
  - "apps/*"
  # a comment
  - "packages/*"
  - "packages/*/*"
  - "packages-local/*"
  - "packages-local/*/*"
catalog:
  react: 19.0.0
`;
const PUBLIC = {
  registry: "https://registry.npmjs.org",
  access: "public",
};

/**
 * A repo root from `{ folder: manifest }`; the root manifest is private
 * unless the map names ".".
 */
const fixture = (manifests, workspace = WORKSPACE) => {
  const root = mkdtempSync(join(tmpdir(), "publish-scope-"));
  roots.push(root);
  const all = { ".": { name: "root", private: true }, ...manifests };

  for (const [folder, manifest] of Object.entries(all)) {
    mkdirSync(join(root, folder), { recursive: true });
    writeFileSync(join(root, folder, "package.json"), JSON.stringify(manifest));
  }
  writeFileSync(join(root, "pnpm-workspace.yaml"), workspace);
  writeFileSync(join(root, "registry.config.json"), JSON.stringify({}));

  return root;
};

after(() => roots.forEach((root) => rmSync(root, { recursive: true })));

describe("workspaceFolders", () => {
  it("lists the root and every folder the workspace globs match, once", () => {
    const root = fixture({
      "apps/web": { name: "web", private: true },
      "packages/styles": { name: "styles" },
      "packages/atoms/button": { name: "button" },
      "packages-local/platform/ui": { name: "ui", private: true },
    });

    assert.deepEqual(workspaceFolders(root), [
      ".",
      "apps/web",
      "packages-local/platform/ui",
      "packages/atoms/button",
      "packages/styles",
    ]);
  });

  it("refuses a glob it cannot read rather than skip a package", () => {
    const root = fixture({}, 'packages:\n  - "apps/**"\n');

    assert.throws(() => workspaceFolders(root), /not one this check reads/);
  });

  it("reads the globs below a comment at column 0 and a blank line", () => {
    const root = fixture(
      { "apps/web": { name: "web", private: true } },
      'packages:\n  - "packages/*"\n# a comment at column 0\n\n  - "apps/*"\ncatalog:\n  react: 19.0.0\n',
    );

    assert.deepEqual(workspaceFolders(root), [".", "apps/web"]);
  });

  it("refuses a line of the package list it cannot read", () => {
    const root = fixture({}, 'packages:\n  - "apps/*"\n{ weird }\n');

    assert.throws(() => workspaceFolders(root), /not one this check reads/);
  });

  it("refuses a workspace folder that is a symlink", () => {
    const root = fixture({ "elsewhere/web": { name: "web" } });
    mkdirSync(join(root, "apps"), { recursive: true });
    symlinkSync(join(root, "elsewhere/web"), join(root, "apps/web"));

    assert.throws(
      () => workspaceFolders(root),
      /apps\/web is, or is under, a symlink/,
    );
  });

  it("refuses a glob with a . or .. segment", () => {
    const root = fixture({}, 'packages:\n  - "packages/../tools/*"\n');

    assert.throws(() => workspaceFolders(root), /not one this check reads/);
  });

  it("refuses a workspace file without a package list", () => {
    const root = fixture({}, "catalog:\n  react: 19.0.0\n");

    assert.throws(() => workspaceFolders(root), /`packages:` list is missing/);
  });
});

describe("publishScopeViolations", () => {
  it("passes when every package outside packages/ is private", () => {
    const root = fixture({
      "apps/web": { name: "web", private: true },
      "packages-local/tooling/lint": { name: "lint", private: true },
      "packages/styles": { name: "styles", publishConfig: PUBLIC },
    });

    assert.deepEqual(publishScopeViolations(root), []);
  });

  it("names an app, a local package and the root that are not private", () => {
    const root = fixture({
      ".": { name: "root" },
      "apps/web": { name: "web", private: false },
      "packages-local/platform/ui": { name: "ui" },
      "packages/styles": { name: "styles" },
    });

    assert.deepEqual(publishScopeViolations(root), [
      { folder: ".", name: "root" },
      { folder: "apps/web", name: "web" },
      { folder: "packages-local/platform/ui", name: "ui" },
    ]);
  });

  it("does not count a private flag that is not the boolean true", () => {
    const root = fixture({ "apps/web": { name: "web", private: "true" } });

    assert.deepEqual(publishScopeViolations(root), [
      { folder: "apps/web", name: "web" },
    ]);
  });
});

describe("isPublishedFolder", () => {
  it("is true under packages/ only, not for packages-local/ or apps/", () => {
    assert.equal(isPublishedFolder("packages/atoms/button"), true);
    assert.equal(isPublishedFolder("packages-local/platform/ui"), false);
    assert.equal(isPublishedFolder("apps/web"), false);
    assert.equal(isPublishedFolder("."), false);
  });

  it("compares normalized segments: a sibling prefix or a .. path is outside", () => {
    assert.equal(isPublishedFolder("packages-extra/x"), false);
    assert.equal(isPublishedFolder("packages/../x"), false);
    assert.equal(isPublishedFolder("packages/../tools/x"), false);
    assert.equal(isPublishedFolder("packages"), false);
    assert.equal(isPublishedFolder("./packages/x"), true);
  });
});

describe("publishScopeViolationsFromPnpm", () => {
  const root = "/repo";
  const list = (...entries) => JSON.stringify(entries);

  it("passes when every package outside packages/ is private", () => {
    const json = list(
      { name: "root", path: "/repo", private: true },
      { name: "web", path: "/repo/apps/web", private: true },
      { name: "styles", path: "/repo/packages/styles" },
    );

    assert.deepEqual(publishScopeViolationsFromPnpm(root, json), []);
  });

  it("names a package outside packages/ that is not private, and one outside the root", () => {
    const json = list(
      { name: "root", path: "/repo" },
      { name: "ui", path: "/repo/packages-local/platform/ui", private: false },
      { name: "far", path: "/elsewhere/far" },
      { name: "styles", path: "/repo/packages/styles" },
    );

    assert.deepEqual(publishScopeViolationsFromPnpm(root, json), [
      { folder: ".", name: "root" },
      { folder: "packages-local/platform/ui", name: "ui" },
      { folder: "../elsewhere/far", name: "far" },
    ]);
  });

  it("fails closed on output it cannot read", () => {
    assert.throws(
      () => publishScopeViolationsFromPnpm(root, "warn"),
      /not JSON/,
    );
    assert.throws(() => publishScopeViolationsFromPnpm(root, "[]"), /empty/);
    assert.throws(
      () => publishScopeViolationsFromPnpm(root, "{}"),
      /empty or not a list/,
    );
    assert.throws(
      () => publishScopeViolationsFromPnpm(root, list({ name: "x" })),
      /without a path/,
    );
  });
});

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
});
