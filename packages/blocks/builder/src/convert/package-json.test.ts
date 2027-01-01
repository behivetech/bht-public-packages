import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  dropJsFromIndex,
  linkBlocksCore,
  prepareManifest,
  updatePackageJson,
} from "./package-json.js";

/** A caret range of a published version, which installs from npm. */
const SHIPPED_RANGE = /^\^\d+\.\d+\.\d+/;

const root = mkdtempSync(join(tmpdir(), "block-package-"));

afterAll(() => rmSync(root, { recursive: true, force: true }));

const packageFolder = (manifest: object): string => {
  const folder = mkdtempSync(join(root, "pkg-"));

  writeFileSync(join(folder, "package.json"), JSON.stringify(manifest));

  return folder;
};

const read = (folder: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(folder, "package.json"), "utf8")) as Record<
    string,
    unknown
  >;

describe("preparing a package for its block", () => {
  it("adds the dependency, the builder, the build check and the block's files before the build", async () => {
    const folder = packageFolder({
      scripts: { build: "tsup && bht-registry-docgen" },
      files: ["dist", "index.ts", "badge.tsx", "badge.module.scss"],
      dependencies: { "@behivetech/get-class-name": "workspace:*" },
    });

    expect(await prepareManifest(folder, "badge")).toContain(
      "run your package manager's install",
    );
    expect(read(folder)).toMatchObject({
      scripts: { build: "block check && tsup && bht-registry-docgen" },
      files: [
        "dist",
        "index.ts",
        "badge.tsx",
        "badge.block.ts",
        "badge.block.css",
        "badge.block.web.ts",
        "badge.block.native.ts",
        "badge.module.scss",
      ],
      dependencies: {
        "@behivetech/blocks.core": expect.stringMatching(SHIPPED_RANGE),
        "@behivetech/get-class-name": "workspace:*",
      },
      devDependencies: {
        "@behivetech/blocks.builder": expect.stringMatching(SHIPPED_RANGE),
      },
    });
  });

  it("writes workspace:* only in a pnpm workspace that holds the packages, and names the lockfile's install command", async () => {
    const workspace = mkdtempSync(join(root, "ws-"));

    writeFileSync(
      join(workspace, "pnpm-workspace.yaml"),
      'packages:\n  - "packages/blocks.*"\n  - "apps/*"\n',
    );
    writeFileSync(join(workspace, "pnpm-lock.yaml"), "");
    ["blocks.core", "blocks.builder"].forEach((name) => {
      mkdirSync(join(workspace, "packages", name), { recursive: true });
      writeFileSync(
        join(workspace, "packages", name, "package.json"),
        JSON.stringify({ name: `@behivetech/${name}`, version: "1.2.3" }),
      );
    });
    const folder = join(workspace, "apps/badge");

    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "package.json"), "{}");

    expect(await prepareManifest(folder, "badge")).toContain(
      "run pnpm install",
    );
    expect(read(folder)).toMatchObject({
      dependencies: { "@behivetech/blocks.core": "workspace:*" },
      devDependencies: { "@behivetech/blocks.builder": "workspace:*" },
    });
  });

  it("writes the installed version as a caret range for a project that has the package in node_modules", async () => {
    const folder = packageFolder({});

    mkdirSync(join(folder, "node_modules/@behivetech/blocks.core"), {
      recursive: true,
    });
    writeFileSync(
      join(folder, "node_modules/@behivetech/blocks.core/package.json"),
      JSON.stringify({ name: "@behivetech/blocks.core", version: "7.8.9" }),
    );

    await prepareManifest(folder, "badge");
    expect(read(folder)).toMatchObject({
      dependencies: { "@behivetech/blocks.core": "^7.8.9" },
    });
  });

  it("changes nothing the second time, and lists no native file for a web-only package", async () => {
    const folder = packageFolder({
      blocks: { native: false },
      scripts: { build: "tsup" },
      files: ["x.tsx"],
    });

    await prepareManifest(folder, "x");
    expect(read(folder).files).toEqual([
      "x.tsx",
      "x.block.ts",
      "x.block.css",
      "x.block.web.ts",
    ]);
    expect(await prepareManifest(folder, "x")).toBeUndefined();
  });

  it("keeps the ranges a package outside the workspace installed blocks.core and the builder with", async () => {
    const folder = packageFolder({
      scripts: { build: "tsup" },
      dependencies: {
        "@behivetech/blocks.core": "^0.1.0",
        "@behivetech/get-class-name": "^1.0.0",
      },
      devDependencies: { "@behivetech/blocks.builder": "^0.1.0" },
    });

    await prepareManifest(folder, "x");
    const done = await updatePackageJson(folder, [
      "no class builder is imported here",
    ]);

    expect(done).toContain("@behivetech/blocks.core kept in dependencies");
    expect(read(folder)).toMatchObject({
      dependencies: { "@behivetech/blocks.core": "^0.1.0" },
      devDependencies: { "@behivetech/blocks.builder": "^0.1.0" },
    });
    expect(read(folder).dependencies).not.toHaveProperty(
      "@behivetech/get-class-name",
    );
  });
});

describe("making blocks.core resolvable for the build", () => {
  it("links the workspace's copy when the package has no link, and leaves an existing one", async () => {
    const workspace = mkdtempSync(join(root, "ws-"));

    writeFileSync(
      join(workspace, "pnpm-workspace.yaml"),
      'packages:\n  - "packages/*/*"\n  - "apps/*"\n',
    );
    mkdirSync(join(workspace, "packages/blocks/core"), { recursive: true });
    writeFileSync(
      join(workspace, "packages/blocks/core/package.json"),
      '{"name":"@behivetech/blocks.core"}',
    );
    mkdirSync(join(workspace, "apps/site"), { recursive: true });
    const folder = join(workspace, "apps/site");

    writeFileSync(join(folder, "package.json"), "{}");

    expect(await linkBlocksCore(folder)).toBe(true);
    expect(
      existsSync(
        join(folder, "node_modules/@behivetech/blocks.core/package.json"),
      ),
    ).toBe(true);
    expect(await linkBlocksCore(folder)).toBe(false);
  });

  it("does nothing outside a workspace that has blocks.core", async () => {
    expect(await linkBlocksCore(packageFolder({}))).toBe(false);
  });
});

describe("the index.ts of a converted component", () => {
  it("re-exports the component without .js, so the native bundle finds its .native file", async () => {
    const folder = packageFolder({});

    writeFileSync(
      join(folder, "index.ts"),
      'export { Badge } from "./badge.js";\nexport type { BadgeProps } from "./badge.js";\nexport { x } from "./other.js";\n',
    );

    expect(await dropJsFromIndex(folder, "badge")).toBe(true);
    expect(readFileSync(join(folder, "index.ts"), "utf8")).toBe(
      'export { Badge } from "./badge";\nexport type { BadgeProps } from "./badge";\nexport { x } from "./other.js";\n',
    );
    expect(await dropJsFromIndex(folder, "badge")).toBe(false);
  });
});
