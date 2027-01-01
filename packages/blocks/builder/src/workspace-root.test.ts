import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { linkBlocksCore, prepareManifest } from "./convert/package-json.js";
import { rangeFor } from "./convert/package-range.js";
import {
  isWorkspaceMember,
  workspaceMembers,
  workspacePackageFolder,
} from "./workspace-root.js";

const scratch = mkdtempSync(join(tmpdir(), "block-workspace-"));

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const CORE = "@behivetech/blocks.core";

/** A pnpm workspace with the given `packages:` globs; `packages` lists folders (from the root) and the name each holds. */
const workspace = (
  globs: readonly string[],
  packages: Readonly<Record<string, string>>,
): string => {
  const root = mkdtempSync(join(scratch, "ws-"));

  writeFileSync(
    join(root, "pnpm-workspace.yaml"),
    `packages:\n${globs.map((glob) => `  - "${glob}"\n`).join("")}`,
  );
  Object.entries(packages).forEach(([folder, name]) => {
    mkdirSync(join(root, folder), { recursive: true });
    writeFileSync(
      join(root, folder, "package.json"),
      JSON.stringify({ name, version: "1.2.3" }),
    );
  });

  return root;
};

describe("the members of a workspace", () => {
  it("applies the ! globs, so an excluded copy is not the package", () => {
    const root = workspace(["packages/**", "!**/fixtures/**"], {
      "packages/a/fixtures/core": CORE,
      "packages/blocks/core": CORE,
    });

    expect(workspacePackageFolder(root, CORE)).toBe(
      join(root, "packages/blocks/core"),
    );
    expect(workspaceMembers(root)).not.toContain(
      join(root, "packages/a/fixtures/core"),
    );
  });

  it("names no member when a ! glob has syntax the reader does not know", () => {
    const root = workspace(["packages/**", "!**/{fixtures,__fixtures__}/**"], {
      "packages/a": "a",
      "packages/a/fixtures/core": CORE,
    });

    expect(workspaceMembers(root)).toEqual([]);
  });

  it("names no member when a ! glob has a . or .. segment or a backslash", () => {
    [
      "!./packages/a/fixtures/**",
      "!packages/../packages/a/fixtures/**",
      "!packages\\a\\fixtures/**",
    ].forEach((exclusion) => {
      const root = workspace(["packages/**", exclusion], {
        "packages/a": "a",
        "packages/a/fixtures/core": CORE,
      });

      expect(workspaceMembers(root)).toEqual([]);
      expect(workspacePackageFolder(root, CORE)).toBeUndefined();
    });
  });

  it("excludes the folders below a ! glob only when it ends in **", () => {
    const root = workspace(["packages/**", "!packages/a"], {
      "packages/a": "a",
      "packages/a/b": "b",
    });
    const deep = workspace(["packages/**", "!packages/a/**"], {
      "packages/a": "a",
      "packages/a/b": "b",
    });

    expect(workspaceMembers(root)).toContain(join(root, "packages/a/b"));
    expect(workspaceMembers(root)).not.toContain(join(root, "packages/a"));
    expect(workspaceMembers(deep)).not.toContain(join(root, "packages/a"));
    expect(workspaceMembers(deep)).not.toContain(join(root, "packages/a/b"));
  });

  it("reads a run of ** as one, and lists each folder once", () => {
    const root = workspace(["packages/**/**/**"], {
      "packages/a/core": CORE,
    });

    expect(workspacePackageFolder(root, CORE)).toBe(
      join(root, "packages/a/core"),
    );
    expect(workspaceMembers(root).length).toBe(
      new Set(workspaceMembers(root)).size,
    );
  });

  it("treats a brace, ?, a class or an extglob as naming no member", () => {
    const root = workspace(
      ["apps/{web,docs}", "apps/we?", "apps/[w]eb", "apps/@(web)"],
      { "apps/web": "web" },
    );

    expect(workspaceMembers(root)).toEqual([]);
    expect(isWorkspaceMember(root, join(root, "apps/web"))).toBe(false);
  });

  it("names only the folders its globs match, and no . or .. segment", () => {
    const root = workspace(["packages/*", "../*", "./apps"], {
      "packages/core": CORE,
      "apps/site": "site",
    });

    expect(workspaceMembers(root)).toEqual([join(root, "packages/core")]);
    expect(isWorkspaceMember(root, join(root, "apps/site"))).toBe(false);
  });

  it("drops a match whose real path is outside the root", () => {
    const outside = mkdtempSync(join(scratch, "outside-"));
    const root = workspace(["packages/*"], {});

    mkdirSync(join(root, "packages"));
    writeFileSync(
      join(outside, "package.json"),
      JSON.stringify({ name: CORE, version: "9.9.9" }),
    );
    symlinkSync(outside, join(root, "packages/evil"), "dir");

    expect(workspacePackageFolder(root, CORE)).toBeUndefined();
  });
});

describe("a project that is not a member of the workspace above it", () => {
  const root = workspace(["packages/*"], { "packages/core": CORE });
  const project = join(root, "tools/proj");

  mkdirSync(project, { recursive: true });
  writeFileSync(join(project, "package.json"), '{"name":"proj"}');

  it("gets no workspace:* range, and no link", async () => {
    expect(rangeFor(project, CORE)).toMatch(/^\^\d+\.\d+\.\d+/);
    expect(await linkBlocksCore(project)).toBe(false);
    await prepareManifest(project, "x");
    expect(
      JSON.parse(readFileSync(join(project, "package.json"), "utf8")),
    ).toMatchObject({
      dependencies: { [CORE]: expect.not.stringContaining("workspace:") },
    });
  });

  it("gets both once a glob names it", () => {
    const member = workspace(["packages/*", "tools/*"], {
      "packages/core": CORE,
      "tools/proj": "proj",
    });

    expect(rangeFor(join(member, "tools/proj"), CORE)).toBe("workspace:*");
  });
});
