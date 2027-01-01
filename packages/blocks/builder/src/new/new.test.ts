import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  lstatSync,
  readdirSync,
  renameSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { runCommand } from "../convert/test-support.js";
import {
  blockFiles,
  camelCase,
  componentNameProblem,
  pascalCase,
} from "./templates.js";
import { scaffoldBlock, writeNewFiles } from "./scaffold.js";

// runs just before each real mkdir, so a test can make a folder appear between scaffold's check and its mkdir
const beforeMkdir = vi.hoisted(() => ({
  hook: undefined as undefined | ((path: string) => void),
}));

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();

  return {
    ...actual,
    mkdirSync: ((...args: Parameters<typeof actual.mkdirSync>) => {
      beforeMkdir.hook?.(String(args[0]));

      return actual.mkdirSync(...args);
    }) as typeof actual.mkdirSync,
  };
});

const BUILDER = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const scratch = mkdtempSync(join(tmpdir(), "block-new-"));

/** A project outside the workspace: an ES module package whose `node_modules` is the builder's, so the block resolves its imports. */
const project = (config?: object): string => {
  const folder = mkdtempSync(join(scratch, "project-"));

  writeFileSync(
    join(folder, "package.json"),
    `${JSON.stringify({ type: "module", ...config })}\n`,
  );
  symlinkSync(
    join(BUILDER, "node_modules"),
    join(folder, "node_modules"),
    "dir",
  );

  return folder;
};

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe("block new", () => {
  let folder: string;

  beforeEach(() => {
    folder = project();
  });

  it("writes the block, both renderers and both specs, and block build then lint succeed", async () => {
    const made = await runCommand(["new", "status-chip", "src"], folder);

    expect(made.status).toBe(0);
    ["block.ts", "tsx", "spec.tsx", "native.tsx", "native.spec.tsx"].forEach(
      (ending) =>
        expect(
          existsSync(join(folder, "src/status-chip", `status-chip.${ending}`)),
        ).toBe(true),
    );
    const web = readFileSync(
      join(folder, "src/status-chip/status-chip.tsx"),
      "utf8",
    );

    expect(web).toContain("useBlock(statusChip, {}, { className, styles })");
    expect(web).toContain("<div {...rest} {...rootProps}>");

    const built = await runCommand(["build", "src"], folder);

    expect(built.status).toBe(0);
    ["block.css", "block.web.ts", "block.native.ts"].forEach((ending) =>
      expect(
        existsSync(join(folder, "src/status-chip", `status-chip.${ending}`)),
      ).toBe(true),
    );
    expect((await runCommand(["check", "src"], folder)).status).toBe(0);
    const linted = await runCommand(["lint", "src"], folder);

    expect(linted.stderr).toBe("");
    expect(linted.status).toBe(0);
  });

  it("writes no native renderer or spec in a web-only package, and build and lint still succeed", async () => {
    const webOnly = project({ blocks: { native: false } });

    expect((await runCommand(["new", "status-chip"], webOnly)).status).toBe(0);
    expect(
      existsSync(join(webOnly, "status-chip/status-chip.native.tsx")),
    ).toBe(false);
    expect(
      existsSync(join(webOnly, "status-chip/status-chip.native.spec.tsx")),
    ).toBe(false);
    expect((await runCommand(["build", "."], webOnly)).status).toBe(0);
    expect(
      existsSync(join(webOnly, "status-chip/status-chip.block.native.ts")),
    ).toBe(false);
    expect((await runCommand(["lint", "."], webOnly)).status).toBe(0);
  });

  it("gives the root class the prefix it is asked for, and adds the client directive", async () => {
    expect(
      (
        await runCommand(
          ["new", "price-tag", "--prefix", "Acme", "--client"],
          folder,
        )
      ).status,
    ).toBe(0);
    expect(
      readFileSync(join(folder, "price-tag/price-tag.block.ts"), "utf8"),
    ).toContain("defineBlock('Acme__PriceTag'");
    expect(
      readFileSync(join(folder, "price-tag/price-tag.tsx"), "utf8"),
    ).toMatch(/^"use client";\n\nimport/);
    expect((await runCommand(["build", "."], folder)).status).toBe(0);
  });

  it("refuses to overwrite and writes nothing when any file exists", async () => {
    const target = join(folder, "status-chip");

    mkdirSync(target);
    writeFileSync(join(target, "status-chip.spec.tsx"), "mine\n");

    const refused = await runCommand(["new", "status-chip"], folder);

    expect(refused.status).toBe(2);
    expect(refused.stderr).toContain("already exists: nothing was written");
    expect(readFileSync(join(target, "status-chip.spec.tsx"), "utf8")).toBe(
      "mine\n",
    );
    expect(existsSync(join(target, "status-chip.block.ts"))).toBe(false);
  });

  it("refuses a name that is not kebab-case or would leave the folder, and a bad prefix or option", async () => {
    for (const name of [
      "../escape",
      "a/b",
      "Status",
      "status_chip",
      "-x",
      "x-",
      "..",
      "",
    ]) {
      const run = await runCommand(["new", name], folder);

      expect(run.status, name).toBe(2);
    }
    expect(
      (await runCommand(["new", "x", "--prefix", "1a"], folder)).status,
    ).toBe(2);
    expect((await runCommand(["new", "x", "--prefix"], folder)).status).toBe(2);
    expect(
      (await runCommand(["new", "x", "--prefix", "--client"], folder)).status,
    ).toBe(2);
    expect((await runCommand(["new", "x", "--bogus"], folder)).status).toBe(2);
    expect((await runCommand(["new"], folder)).status).toBe(2);
    expect(existsSync(join(folder, "escape"))).toBe(false);
    expect(existsSync(join(dirname(folder), "escape"))).toBe(false);
  });

  it("accepts --prefix=<value>", async () => {
    expect(
      (await runCommand(["new", "tag", "--prefix=Acme"], folder)).status,
    ).toBe(0);
    expect(readFileSync(join(folder, "tag/tag.block.ts"), "utf8")).toContain(
      "'Acme__Tag'",
    );
  });

  it("writes a digit-led part as the generators' Handlebars helpers do, so the index and the example name the same component", () => {
    expect(pascalCase("heading-2")).toBe("Heading_2");
    expect(camelCase("heading-2")).toBe("heading_2");
    expect(pascalCase("x2-y")).toBe("X2Y");
    expect(pascalCase("a-2b-c")).toBe("A_2bC");
  });

  it("blockFiles itself refuses a name that would leave the folder and a prefix that would break out of the string", () => {
    expect(() => blockFiles({ name: "../x", native: true })).toThrow(
      "not a component name",
    );
    expect(() => blockFiles({ name: "x", prefix: "X'", native: true })).toThrow(
      "not a root class prefix",
    );
    expect(() =>
      blockFiles({ name: "x", prefix: "X__{}", native: false }),
    ).toThrow("not a root class prefix");
  });

  it("refuses a name that is a reserved word or that the generated files declare themselves", async () => {
    for (const name of [
      "delete",
      "new",
      "default",
      "enum",
      "use-block",
      "styles-for",
      "view",
      "text",
      "styles",
      "children",
      "rest",
      "define-block",
      "tokens",
    ]) {
      expect(() => blockFiles({ name, native: true }), name).toThrow(
        "cannot be a component name",
      );
      expect((await runCommand(["new", name], folder)).status, name).toBe(2);
      expect(existsSync(join(folder, name)), name).toBe(false);
    }
    expect(() =>
      blockFiles({ name: "delete-button", native: true }),
    ).not.toThrow();
  });

  it("refuses a component folder that is a link, and writes nothing through it", async () => {
    const outside = mkdtempSync(join(scratch, "outside-"));

    symlinkSync(outside, join(folder, "status-chip"), "dir");
    const refused = await runCommand(["new", "status-chip"], folder);

    expect(refused.status).toBe(2);
    expect(refused.stderr).toContain("is a link");
    expect(readdirSync(outside)).toEqual([]);
    expect(lstatSync(join(folder, "status-chip")).isSymbolicLink()).toBe(true);
  });

  it("undoes what a failed write already wrote, and the folder it made", () => {
    const target = join(folder, "made");

    expect(() =>
      writeNewFiles(target, [
        { path: join(target, "first.txt"), text: "1" },
        { path: join(target, "missing/second.txt"), text: "2" },
      ]),
    ).toThrow();
    expect(existsSync(target)).toBe(false);

    mkdirSync(target);
    expect(() =>
      writeNewFiles(target, [
        { path: join(target, "first.txt"), text: "1" },
        { path: join(target, "missing/second.txt"), text: "2" },
      ]),
    ).toThrow();
    expect(readdirSync(target)).toEqual([]);
  });

  it("undoes the folders above the component folder that its own mkdir created, and keeps the ones that were there", () => {
    const made = join(folder, "a/b");
    const target = join(made, "c");
    const failing = [
      { path: join(target, "first.txt"), text: "1" },
      { path: join(target, "missing/second.txt"), text: "2" },
    ];

    expect(() => writeNewFiles(target, failing)).toThrow();
    expect(existsSync(join(folder, "a"))).toBe(false);

    mkdirSync(made, { recursive: true });
    expect(() => writeNewFiles(target, failing)).toThrow();
    expect(existsSync(target)).toBe(false);
    expect(existsSync(made)).toBe(true);
  });

  it("removes only the folders it made when a level cannot be made, and keeps what was there", () => {
    const blocker = join(folder, "blocker");

    writeFileSync(blocker, "a file");

    expect(() =>
      writeNewFiles(join(blocker, "c"), [
        { path: join(blocker, "c/x.txt"), text: "1" },
      ]),
    ).toThrow();
    expect(readFileSync(blocker, "utf8")).toBe("a file");
  });

  it("never removes a level that another process made first (EEXIST), and removes the ones it made", () => {
    const target = join(folder, "a/b/c");

    beforeMkdir.hook = (path) => {
      if (path === join(folder, "a")) {
        beforeMkdir.hook = undefined;
        mkdirSync(path);
      }
    };

    try {
      expect(() =>
        writeNewFiles(target, [
          { path: join(target, "first.txt"), text: "1" },
          { path: join(target, "missing/second.txt"), text: "2" },
        ]),
      ).toThrow();
    } finally {
      beforeMkdir.hook = undefined;
    }
    expect(existsSync(join(folder, "a"))).toBe(true);
    expect(existsSync(join(folder, "a/b"))).toBe(false);
  });

  it("leaves a folder swapped in mid-run, and the folders above it, alone", () => {
    const target = join(folder, "a/b/comp");
    const moved = join(folder, "moved");

    expect(() =>
      writeNewFiles(target, [
        {
          path: join(target, "x.txt"),
          get text(): string {
            renameSync(target, moved);
            mkdirSync(target);
            throw new Error("boom");
          },
        },
      ]),
    ).toThrow("boom");
    expect(existsSync(target)).toBe(true);
    expect(existsSync(join(folder, "a/b"))).toBe(true);
  });

  it.skipIf(process.platform === "win32")(
    "undoes a write that stops partway at a file size limit, so no truncated file is left",
    () => {
      const target = join(folder, "half");
      const script = `import { writeNewFiles } from ${JSON.stringify(join(BUILDER, "src/new/scaffold.ts"))};
try {
  writeNewFiles(${JSON.stringify(target)}, [{ path: ${JSON.stringify(join(target, "a.ts"))}, text: "x".repeat(4096) }]);
  console.log("no error");
} catch {
  console.log("threw");
}`;
      // the limit is 1 block (1024 bytes for bash's `ulimit -f`); the signal that would end the process is ignored so the write fails with EFBIG
      const run = spawnSync(
        "bash",
        [
          "-c",
          `trap '' XFSZ; ulimit -f 1; "$0" --import tsx --input-type=module -e "$1"`,
          process.execPath,
          script,
        ],
        { cwd: BUILDER, encoding: "utf8" },
      );

      expect(run.stdout.trim(), run.stderr).toBe("threw");
      expect(existsSync(target)).toBe(false);
    },
  );

  it("does not delete through a folder that was swapped for a link during the write", () => {
    const target = join(folder, "swapped");
    const outside = mkdtempSync(join(scratch, "elsewhere-"));

    writeFileSync(join(outside, "first.txt"), "not ours");
    expect(() =>
      writeNewFiles(target, [
        { path: join(target, "first.txt"), text: "1" },
        {
          path: join(target, "second.txt"),
          get text(): string {
            renameSync(target, `${target}-moved`);
            symlinkSync(outside, target, "dir");
            throw new Error("write failed");
          },
        },
      ]),
    ).toThrow("write failed");
    expect(readFileSync(join(outside, "first.txt"), "utf8")).toBe("not ours");
  });

  it("refuses a dangling link in place of the component folder with a clear message", async () => {
    symlinkSync(join(folder, "nowhere"), join(folder, "gone-chip"), "dir");
    const refused = await runCommand(["new", "gone-chip"], folder);

    expect(refused.status).toBe(2);
    expect(refused.stderr).toContain("is a link");
  });

  it("answers why a name cannot be written, for a generator's prompt", () => {
    expect(componentNameProblem("status-chip")).toBeUndefined();
    expect(componentNameProblem("view")).toContain(
      "cannot be a component name",
    );
    expect(componentNameProblem("Bad")).toContain("not a component name");
  });

  it("names the files and the exports from the kebab-case name", () => {
    const files = blockFiles({ name: "x2-y", native: true }).map(
      ({ file }) => file,
    );

    expect(files).toEqual([
      "x2-y.block.ts",
      "x2-y.tsx",
      "x2-y.spec.tsx",
      "x2-y.native.tsx",
      "x2-y.native.spec.tsx",
    ]);
    expect(() =>
      scaffoldBlock({ name: "Bad", parent: folder, native: true }),
    ).toThrow("not a component name");
  });
});
