import * as fs from "node:fs";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { a11yOptionsOf, forgetBlockNames } from "./a11y-options.js";

// counts the folders the walk lists, and leaves `readdirSync` doing what it did
vi.mock("node:fs", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs")>();

  return { ...original, readdirSync: vi.fn(original.readdirSync) };
});

const made: string[] = [];

/** A package of `count` block files, each declaring a node of its own block, and the block file to ask about. */
const packageOf = (count: number): string[] => {
  const dir = mkdtempSync(join(tmpdir(), "a11y-walk-"));
  const names = Array.from({ length: count }, (_, at) => `BHT__Block${at}`);

  made.push(dir);
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({
      blocks: { a11y: { notText: names.map((name) => `${name}.children.x`) } },
    }),
  );
  return names.map((name, at) => {
    const folder = join(dir, "src", `block-${at}`);

    mkdirSync(folder, { recursive: true });
    writeFileSync(
      join(folder, "x.block.ts"),
      `export const x = defineBlock("${name}", {});`,
    );

    return join(folder, "x.block.ts");
  });
};

afterEach(() => {
  vi.mocked(fs.readdirSync).mockClear();
  made
    .splice(0)
    .forEach((dir) => rmSync(dir, { recursive: true, force: true }));
});

describe("the walk of a package for its block names", () => {
  it("reads the package's folders once, however many block files ask", () => {
    const files = packageOf(6);

    a11yOptionsOf(files[0] as string);
    const walkedOnce = vi.mocked(fs.readdirSync).mock.calls.length;

    files.forEach((file) => a11yOptionsOf(file));

    expect(walkedOnce).toBeGreaterThan(0);
    expect(vi.mocked(fs.readdirSync).mock.calls.length).toBe(walkedOnce);
  });

  it("walks again, once, when a declaration names a block the first walk did not see", () => {
    const [first] = packageOf(1) as [string];
    const dir = join(first, "..", "..", "..");
    const declare = (names: string[]) =>
      writeFileSync(
        join(dir, "package.json"),
        JSON.stringify({
          blocks: { a11y: { notText: names.map((n) => `${n}.children.x`) } },
        }),
      );
    const walks = () => vi.mocked(fs.readdirSync).mock.calls.length;

    a11yOptionsOf(first);
    const afterFirst = walks();

    mkdirSync(join(dir, "src", "later"), { recursive: true });
    writeFileSync(
      join(dir, "src", "later", "later.block.ts"),
      'export const later = defineBlock("BHT__Later", {});',
    );
    declare(["BHT__Block0", "BHT__Later"]);
    a11yOptionsOf(first);
    const afterSecond = walks();

    a11yOptionsOf(first);

    // the second call walked the package once more (it has one folder more), and the third found it all in the walk
    expect(afterSecond).toBeGreaterThan(afterFirst);
    expect(afterSecond - afterFirst).toBeLessThanOrEqual(afterFirst + 1);
    expect(walks()).toBe(afterSecond);
  });

  it("still refuses a declaration that names no block, after the second walk", () => {
    const [first] = packageOf(1) as [string];
    const dir = join(first, "..", "..", "..");

    a11yOptionsOf(first);
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({
        blocks: { a11y: { notText: ["BHT__Gone.children.x"] } },
      }),
    );

    expect(() => a11yOptionsOf(first)).toThrow(
      "no block of this package is called BHT__Gone (its blocks: BHT__Block0)",
    );
  });

  it("walks again after forgetBlockNames, which a watch calls before a rebuild", () => {
    const [first] = packageOf(1) as [string];

    a11yOptionsOf(first);
    const afterFirst = vi.mocked(fs.readdirSync).mock.calls.length;

    forgetBlockNames();
    a11yOptionsOf(first);

    expect(vi.mocked(fs.readdirSync).mock.calls.length).toBe(afterFirst * 2);
  });
});
