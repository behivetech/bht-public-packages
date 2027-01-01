import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { buildCommandFor } from "./build-command.js";
import { renderBlockOutputs } from "./build-file.js";

const scratch = mkdtempSync(join(tmpdir(), "block-command-"));

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const BLOCK = `export const demo = { name: "BHT__Demo", definition: { opacity: 1 } };\n`;

/** A repo folder with the given files and a `src/demo.block.ts` in it; returns the block file. */
const repo = (name: string, files: Record<string, string>): string => {
  const root = join(scratch, name);

  mkdirSync(join(root, "src"), { recursive: true });
  writeFileSync(join(root, "src", "demo.block.ts"), BLOCK);
  Object.entries(files).forEach(([file, text]) =>
    writeFileSync(join(root, file), text),
  );

  return join(root, "src", "demo.block.ts");
};

describe("the command a generated header names", () => {
  it.each([
    ["pnpm-lock.yaml", "`pnpm block:build`"],
    ["package-lock.json", "`npm run block:build`"],
    ["yarn.lock", "`yarn block:build`"],
    ["bun.lock", "`bun run block:build`"],
    ["bun.lockb", "`bun run block:build`"],
  ])("a repo with %s", (lockfile, command) => {
    const file = repo(`lock-${lockfile}`, {
      "package.json": '{"type":"module"}\n',
      [lockfile]: "",
    });

    expect(buildCommandFor(file)).toBe(command);
  });

  it.each([
    ["pnpm@12.18.0", "`pnpm block:build`"],
    ["npm@10.9.0", "`npm run block:build`"],
    ["yarn@4.5.0", "`yarn block:build`"],
    ["bun@1.2.0", "`bun run block:build`"],
  ])("a repo whose package.json says packageManager %s", (field, command) => {
    const file = repo(`field-${field}`, {
      "package.json": JSON.stringify({ packageManager: field }),
    });

    expect(buildCommandFor(file)).toBe(command);
  });

  it("prefers the packageManager field to a lockfile", () => {
    const file = repo("both", {
      "package.json": '{"packageManager":"yarn@4.5.0"}',
      "package-lock.json": "",
    });

    expect(buildCommandFor(file)).toBe("`yarn block:build`");
  });

  it("reads the field from the nearest package.json above the block, a package inside a workspace included", () => {
    const file = repo("workspace", {
      "package.json": '{"packageManager":"pnpm@12.18.0"}',
      "pnpm-lock.yaml": "",
    });
    const inner = join(scratch, "workspace", "src", "package.json");

    writeFileSync(inner, '{"type":"module"}\n');
    expect(buildCommandFor(file)).toBe("`pnpm block:build`");
  });

  it("skips an unknown packageManager and a package.json that is not JSON, and falls back to the lockfile", () => {
    const file = repo("odd", {
      "package.json": "{ not json",
      "package-lock.json": "",
    });

    writeFileSync(
      join(scratch, "odd", "src", "package.json"),
      '{"packageManager":"deno@2"}',
    );
    expect(buildCommandFor(file)).toBe("`npm run block:build`");
  });

  it("lets a lockfile in a nearer folder beat a field in an ancestor folder", () => {
    const file = repo("nested", {
      "package.json": '{"packageManager":"pnpm@12.18.0"}',
    });
    const inner = join(scratch, "nested", "src");

    writeFileSync(join(inner, "package.json"), '{"type":"module"}\n');
    writeFileSync(join(inner, "package-lock.json"), "");
    expect(buildCommandFor(file)).toBe("`npm run block:build`");
  });

  it("ignores a manifest and a lockfile above the folder that holds .git", () => {
    const file = repo("outer/checkout", {
      "package.json": '{"type":"module"}\n',
    });

    mkdirSync(join(scratch, "outer", "checkout", ".git"));
    writeFileSync(
      join(scratch, "outer", "package.json"),
      '{"packageManager":"pnpm@12.18.0"}',
    );
    writeFileSync(join(scratch, "outer", "yarn.lock"), "");
    expect(buildCommandFor(file)).toBe("the `block:build` script");
  });

  it("still reads the folder that holds .git itself", () => {
    const file = repo("rooted", { "package-lock.json": "" });

    mkdirSync(join(scratch, "rooted", ".git"));
    expect(buildCommandFor(file)).toBe("`npm run block:build`");
  });

  it("names no manager when one folder holds the lockfiles of two and no field, and bun's two lockfiles together still mean bun", () => {
    const two = repo("two", { "package-lock.json": "", "yarn.lock": "" });
    const bun = repo("bun-both", { "bun.lock": "", "bun.lockb": "" });

    expect(buildCommandFor(two)).toBe("the `block:build` script");
    expect(buildCommandFor(bun)).toBe("`bun run block:build`");
  });

  it("names no manager when the repo shows none", () => {
    const file = repo("none", { "package.json": '{"type":"module"}\n' });

    expect(buildCommandFor(file)).toBe("the `block:build` script");
  });
});

describe("the header of each generated file", () => {
  it.each([
    ["npm", { "package-lock.json": "" }, "run `npm run block:build`."],
    ["yarn", { "yarn.lock": "" }, "run `yarn block:build`."],
    ["bun", { "bun.lock": "" }, "run `bun run block:build`."],
    ["pnpm", { "pnpm-lock.yaml": "" }, "run `pnpm block:build`."],
    ["no manager", {}, "run the `block:build` script."],
  ])(
    "names the command of %s in the CSS, web and native files",
    async (name, lock, tail) => {
      const file = repo(`out-${name}`, {
        "package.json": '{"type":"module"}\n',
        ...lock,
      });
      const outputs = await renderBlockOutputs(file);
      const texts = Object.values(outputs);

      expect(texts).toHaveLength(3);
      texts.forEach((text) => {
        const first = text.split("\n")[0] as string;

        expect(first).toMatch(
          /^(\/\*|\/\/) GENERATED from demo\.block\.ts by /,
        );
        expect(first).toContain(`Do not edit by hand: ${tail}`);
      });
    },
  );

  it("is the same on every run for the same files, so a check passes on another machine", async () => {
    const file = repo("stable", {
      "package.json": '{"type":"module"}\n',
      "package-lock.json": "",
    });

    expect(await renderBlockOutputs(file)).toEqual(
      await renderBlockOutputs(file),
    );
  });
});
