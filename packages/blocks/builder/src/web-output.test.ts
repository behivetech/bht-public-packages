import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { afterAll, describe, expect, it } from "vitest";
import { createWebBlock } from "../../core/src/web-block.js";
import { resolveBlock } from "../../core/src/resolve-block.js";
import type { AnyBlock } from "../../core/src/types.js";
import {
  buildBlockFile,
  findOrphanedOutputs,
  renderBlockOutputs,
  staleOutputs,
  webPathFor,
} from "./build-file.js";

const scratch = mkdtempSync(join(tmpdir(), "block-web-"));

writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

/** A block with a root, children, variants, a variant's nested child, `vars`, `a11y` and every hatch. */
const SOURCE = `export const demo = {
  name: "BHT__Demo",
  definition: {
    backgroundColor: "#fefefe",
    padding: "1rem",
    a11y: { role: "group" },
    vars: { image: "demo-image" },
    states: { hover: { opacity: 0.77 } },
    nth: { notFirst: { marginBlockStart: "2rem" } },
    media: { maxSm: { padding: "3rem" } },
    web: { cursor: "zoom-in" },
    native: { hitSlop: 11 },
    children: {
      label: { color: "#010101", vars: { accent: "demo-accent" } },
      icon: { a11y: { hidden: true }, fontSize: "1.5rem" },
    },
    variants: {
      loud: {
        fontWeight: "bold",
        a11y: { busy: true },
        children: { label: { opacity: 0.4 }, icon: { a11y: { hidden: false } } },
      },
      quiet: { opacity: 0.3 },
    },
  },
};\n`;

/** Runs a web module's text with `createWebBlock` stood in for the import, and returns the block it exports. */
const blockOf = (text: string, exported: string): AnyBlock => {
  const code = ts.transpileModule(text.replace(/^import .*$/gm, ""), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports: Record<string, AnyBlock> = {};

  // runs the generated module under test, with its one run-time import stood in
  new Function("exports", "__bhtCreateWebBlock", code)(exports, createWebBlock);

  return exports[exported] as AnyBlock;
};

const written = async (
  name: string,
  source: string,
): Promise<{ file: string; text: string }> => {
  const file = join(scratch, `${name}.block.ts`);

  writeFileSync(file, source);

  return {
    file,
    text: (await renderBlockOutputs(file))[webPathFor(file)] as string,
  };
};

describe("the web module", () => {
  it("is named <name>.block.web.ts beside the source", () => {
    expect(webPathFor("/a/b/card.block.ts")).toBe("/a/b/card.block.web.ts");
  });

  it("starts with a GENERATED header, imports createWebBlock at run time and the source as a type only", async () => {
    const { text } = await written("header", SOURCE);

    expect(text).toMatch(/^\/\/ GENERATED from header\.block\.ts by /);
    expect(text).toContain(
      'import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";',
    );
    expect(text).toContain(
      'import type { demo as __bht0_source } from "./header.block";',
    );
    expect(text.match(/^import /gm)).toHaveLength(2);
  });

  it("holds names, accessibility and vars, and no style value, token or hatch", async () => {
    const { text } = await written("bare", SOURCE);
    const body = text.split("\n").slice(1).join("\n");

    for (const style of [
      "fefefe",
      "010101",
      "1rem",
      "1.5rem",
      "2rem",
      "3rem",
      "0.4",
      "0.77",
      "0.3",
      "bold",
      "zoom-in",
      "hitSlop",
      "hover",
      "notFirst",
      "maxSm",
      "backgroundColor",
      "padding",
      "opacity",
      "fontSize",
    ]) {
      expect(body, style).not.toContain(style);
    }
    expect(body).toContain('"BHT__Demo"');
    expect(body).toContain('vars: { image: "demo-image" }');
    expect(body).toContain('vars: { accent: "demo-accent" }');
    expect(body).toContain('role: "group"');
  });

  it("gives the web resolveBlock what defineBlock's definition gave it: the same classes, attributes and custom properties", async () => {
    const { file, text } = await written("same", SOURCE);
    const generated = blockOf(text, "demo");
    const source = (await import("./load-blocks.js")).loadBlocks;
    const [loaded] = await source(file);
    const original = {
      name: (loaded as { name: string }).name,
      definition: (loaded as { definition: unknown }).definition,
    } as AnyBlock;

    for (const variants of [
      {},
      { loud: true },
      { quiet: true },
      { loud: true, quiet: true },
    ]) {
      const input = {
        a11y: { label: "Name" },
        vars: { image: "url(a.png)" },
      };
      const both = [original, generated].map((block) => {
        const { root, child } = resolveBlock(
          block,
          variants as never,
          input as never,
        );

        return {
          root,
          label: child("label" as never, { vars: { accent: "red" } } as never),
          icon: child("icon" as never),
        };
      });

      expect(both[1]).toEqual(both[0]);
    }
  });

  it("exports a block under every name the source exports it as, once", async () => {
    const { text } = await written(
      "alias",
      `const demo = { name: "BHT__Alias", definition: { opacity: 1 } };\nexport { demo };\nexport default demo;\n`,
    );

    expect(text.match(/__bhtCreateWebBlock<\s*typeof/g)).toHaveLength(1);
    expect(text).toContain("export const demo: typeof __bht0_source");
    expect(text).toContain("export default demo;");
  });

  it("writes a block file with several blocks as several calls, in source order", async () => {
    const { text } = await written(
      "many",
      `export const one = { name: "BHT__One", definition: { opacity: 1 } };\nexport const two = { name: "BHT__Two", definition: { opacity: 1 } };\n`,
    );

    expect(text.match(/__bhtCreateWebBlock<\s*typeof/g)).toHaveLength(2);
    expect(text.indexOf("BHT__One")).toBeLessThan(text.indexOf("BHT__Two"));
  });

  it("writes a name as an escaped string literal", async () => {
    const { text } = await written(
      "escaped",
      `export const demo = { name: "BHT__Demo", definition: { vars: { image: "a-b" }, children: { x: {} } } };\n`,
    );

    expect(text).toContain('"BHT__Demo"');
  });

  it("is written for a web-only package and checked: missing, stale and orphaned ones are found", async () => {
    const file = join(scratch, "check.block.ts");

    writeFileSync(file, SOURCE);
    expect(await staleOutputs(file)).toContain(webPathFor(file));
    await buildBlockFile(file);
    expect(await staleOutputs(file)).toEqual([]);
    writeFileSync(webPathFor(file), "// edited by hand\n");
    expect(await staleOutputs(file)).toEqual([webPathFor(file)]);
    await buildBlockFile(file);
    writeFileSync(join(scratch, "gone.block.web.ts"), "export {};\n");
    expect(await findOrphanedOutputs(scratch)).toEqual([
      join(scratch, "gone.block.web.ts"),
    ]);
  });
});
