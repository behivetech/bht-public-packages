import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { afterAll, describe, expect, it } from "vitest";
import { createNativeBlock } from "../../core/src/native-runtime.js";
import { resolveBlock } from "../../core/src/resolve-block.native.js";
import type { AnyBlock } from "../../core/src/types.js";
import { nativePathFor, renderBlockOutputs } from "./build-file.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const EXPECTED = join(HERE, "__fixtures__/expected");

interface Payload {
  structure: Record<string, unknown>;
  sheets: {
    light: Record<string, unknown>;
    dark: Record<string, unknown>;
  };
  plan: {
    root: unknown[];
    children: Record<string, unknown[]>;
  };
}

/**
 * Runs a native module's text with `StyleSheet` and `createNativeBlock` stood in, and returns what it hands
 * to `createNativeBlock`: the file is TypeScript, so it is transpiled first, and its imports dropped.
 */
const payloadOf = (text: string): { name: string; payload: Payload } => {
  const code = ts.transpileModule(text.replace(/^import .*$/gm, ""), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  let made: { name: string; payload: Payload } | undefined;
  const styleSheet = { create: <T>(styles: T): T => styles };
  const create = (name: string, payload: Payload) => {
    made = { name, payload };

    return made;
  };

  // runs the generated module under test, with its two imports stood in
  new Function(
    "exports",
    "StyleSheet",
    "createNativeBlock",
    "__bhtStyleSheet",
    "__bhtCreateNativeBlock",
    code,
  )({}, styleSheet, create, styleSheet, create);

  return made as { name: string; payload: Payload };
};

const built = async (name: string) => {
  const file = join(HERE, `__fixtures__/${name}.block.ts`);
  const outputs = await renderBlockOutputs(file);

  return { text: outputs[nativePathFor(file)] as string, outputs };
};

/** The entries that are the same object in the light and the dark sheet. */
const sharedKeys = (payload: Payload): string[] =>
  Object.keys(payload.sheets.light)
    .filter((key) => payload.sheets.light[key] === payload.sheets.dark[key])
    .sort();

const expected = (name: string) =>
  payloadOf(readFileSync(join(EXPECTED, `${name}.native.txt`), "utf8"));

describe("the worked examples, on native", () => {
  it.each(["button", "card-fixture"])(
    "%s builds to the StyleSheets and the plan of the contract's expected native module",
    async (name) => {
      const { text } = await built(name);
      const mine = payloadOf(text);
      const theirs = expected(name);

      expect(mine.name).toBe(theirs.name);
      expect(mine.payload.sheets).toEqual(theirs.payload.sheets);
      expect(mine.payload.plan).toEqual(theirs.payload.plan);
      // and the same entries are one object in both schemes (contract 5.3, D2)
      expect(sharedKeys(mine.payload)).toEqual(sharedKeys(theirs.payload));
    },
  );

  it.each(["button", "card-fixture"])(
    "%s writes the accessibility each node declares into the structure, as the contract's expected module has it",
    async (name) => {
      const mine = payloadOf((await built(name)).text);

      expect(mine.payload.structure).toEqual(expected(name).payload.structure);
    },
  );

  it.each([
    ["button", "root", "__label"],
    ["card-fixture", "__heading", "root"],
  ])(
    "%s: an entry that reads no color token is the same object in both schemes, one that does is not",
    async (name, shared, perScheme) => {
      const { payload } = payloadOf((await built(name)).text);
      const { light, dark } = payload.sheets;

      expect(light[shared]).toBeDefined();
      expect(light[shared]).toBe(dark[shared]);
      if (name === "card-fixture") {
        expect(light[perScheme]).not.toBe(dark[perScheme]);
      }
    },
  );

  it("keeps the touch target the contract's Button asks for, as a prop of the root and not a style", async () => {
    const { text } = await built("button");
    const { payload } = payloadOf(text);

    expect(payload.structure.hitSlop).toBe(6);
    expect(JSON.stringify(payload.sheets)).not.toContain("hitSlop");
  });

  it("names every child and variant in the structure, so an unknown name is found at run time", async () => {
    const { payload } = payloadOf((await built("card-fixture")).text);

    expect(Object.keys(payload.structure.children as object)).toEqual([
      "header",
      "heading",
      "icon",
      "title",
      "action",
      "bodyPadding",
    ]);
    expect(Object.keys(payload.structure.variants as object)).toEqual([
      "interactive",
      "scrollableBody",
      "paddingNone",
      "paddingSm",
      "paddingMd",
      "paddingLg",
    ]);
  });

  it("starts the module with a GENERATED header and imports the block's type from its source", async () => {
    const { text } = await built("button");

    expect(text).toMatch(/^\/\/ GENERATED from button\.block\.ts by /);
    expect(text).toContain(
      'import type { button as __bht0_source } from "./button.block";',
    );
    expect(text).toContain(
      'import { StyleSheet as __bhtStyleSheet } from "react-native";',
    );
  });
});

describe("the builder's output, read by the native resolver", () => {
  it("gives a child its base style, then its style under each variant that restyles it, in the scheme asked for", async () => {
    const { name, payload } = payloadOf((await built("card-fixture")).text);
    const block = createNativeBlock(
      name,
      payload as never,
    ) as unknown as AnyBlock;
    const { root, child } = resolveBlock(
      block,
      { paddingSm: true, interactive: true } as never,
      { scheme: "dark" },
    );

    expect(child("bodyPadding" as never).style).toEqual([
      { color: "#e2e2e2" },
      payload.sheets.dark["__bodyPadding"],
      payload.sheets.dark["--interactive__bodyPadding"],
      payload.sheets.dark["--paddingSm__bodyPadding"],
    ]);
    expect(payload.sheets.dark["--paddingSm__bodyPadding"]).toEqual({
      paddingTop: 12,
      paddingRight: 12,
      paddingBottom: 12,
      paddingLeft: 12,
    });
    expect(root.style).toEqual([
      payload.sheets.dark["root"],
      payload.sheets.dark["--interactive"],
    ]);
  });
});

describe("what the native builder refuses", () => {
  const scratch = mkdtempSync(join(tmpdir(), "block-native-"));
  let count = 0;

  writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');
  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  const refused = async (definition: string) => {
    count += 1;
    const file = join(scratch, `bad${count}.block.ts`);

    writeFileSync(
      file,
      `export const bad = { name: "BHT__Bad", definition: ${definition} };\n`,
    );

    return renderBlockOutputs(file);
  };

  it("names the key of an em letter spacing with no font size to multiply by", async () => {
    await expect(refused('{ letterSpacing: "0.01em" }')).rejects.toThrow(
      /bad\d+\.block\.ts: BHT__Bad\.letterSpacing: an em letter spacing needs a fontSize/,
    );
  });

  it("names the key of a native hatch property that does not exist", async () => {
    await expect(refused("{ native: { cursor: 'pointer' } }")).rejects.toThrow(
      /BHT__Bad\.native\.cursor/,
    );
  });

  it("refuses a hitSlop that is not a number or a box of numbers", async () => {
    await expect(refused("{ native: { hitSlop: 'big' } }")).rejects.toThrow(
      /BHT__Bad\.native\.hitSlop/,
    );
  });

  it("refuses a state or an nth key the contract does not have", async () => {
    await expect(
      refused("{ states: { visited: { opacity: 1 } } }"),
    ).rejects.toThrow(/BHT__Bad\.states\.visited: is not one of/);
  });

  it("refuses two borders with different styles in one entry", async () => {
    await expect(
      refused(
        "{ borderTop: [1, 'solid', '#000000'], borderBottom: [1, 'dashed', '#000000'] }",
      ),
    ).rejects.toThrow(/different styles/);
  });
});

describe("the native module for a block with nothing to style", () => {
  it("writes an empty plan for a child and no per-scheme sheet when no entry reads a color token", async () => {
    const dir = mkdtempSync(join(tmpdir(), "block-native-plain-"));
    const file = join(dir, "plain.block.ts");

    writeFileSync(join(dir, "package.json"), '{"type":"module"}\n');
    writeFileSync(
      file,
      `export const plain = { name: "BHT__Plain", definition: { children: { label: {} }, variants: { loud: { opacity: 1 } } } };\n`,
    );
    const text = (await renderBlockOutputs(file))[
      nativePathFor(file)
    ] as string;
    const { payload } = payloadOf(text);

    expect(payload.plan).toEqual({
      root: [{ key: "--loud", when: { variant: "loud" } }],
      children: { label: [] },
    });
    expect(text).not.toContain("const light");
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("export names and the base font size", () => {
  const scratch = mkdtempSync(join(tmpdir(), "block-native-exports-"));
  let count = 0;

  writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');
  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  const render = async (text: string) => {
    count += 1;
    const file = join(scratch, `e${count}.block.ts`);

    writeFileSync(file, text);

    return (await renderBlockOutputs(file))[nativePathFor(file)] as string;
  };

  it("carries a default export and an alias of a block into the module, with one definition", async () => {
    const text = await render(
      `export const card = { name: "BHT__Card", definition: { opacity: 1 } };\nexport default card;\nexport { card as alias };\n`,
    );

    expect(text.match(/__bhtCreateNativeBlock<\s*typeof/g)).toHaveLength(1);
    // a module's exports are sorted, so `alias` is the first name and carries the definition
    expect(text).toContain("export const alias: typeof __bht0_source");
    expect(text).toMatch(/export default alias;/);
    expect(text).toMatch(/export \{ alias as card \};/);
  });

  it("exports a block that is only the default export as the default", async () => {
    const text = await render(
      `const card = { name: "BHT__Card", definition: { opacity: 1 } };\nexport default card;\n`,
    );

    expect(text).toContain(
      "export default __bhtCreateNativeBlock<typeof __bht0_source>(",
    );
    expect(text).toContain('import type __bht0_source from "./e');
  });

  it("writes a module that declares no name twice for a block exported as shared, light, dark or source", async () => {
    const text = await render(
      `export const shared = { name: "BHT__S", definition: { backgroundColor: "#111111" } };\nexport const light = { name: "BHT__L", definition: { opacity: 1 } };\nexport { light as dark, light as source, light as StyleSheet, light as createNativeBlock };\n`,
    );
    const declared = [...text.matchAll(/^(?:const|export const) (\w+)/gm)].map(
      (match) => match[1],
    );

    expect(new Set(declared).size).toBe(declared.length);
    expect(text).toContain("export const shared: typeof __bht");
    // sorted, `StyleSheet` is the first name of the second block and carries its definition
    expect(text).toContain("export const StyleSheet: typeof __bht");
    expect(text).toContain("export { StyleSheet as light };");
  });

  it("refuses an export name that is not an identifier, naming it", async () => {
    await expect(
      render(
        `const card = { name: "BHT__Card", definition: { opacity: 1 } };\nexport { card as "a-b" };\n`,
      ),
    ).rejects.toThrow(/a-b: is not an export name/);
  });

  it("multiplies an em letter spacing by the font size actually written for the base entry, the hatch's first", async () => {
    const text = await render(
      `export const b = { name: "BHT__B", definition: { children: { label: { fontSize: "1rem", native: { fontSize: 20 } } }, variants: { loose: { children: { label: { letterSpacing: "0.1em" } } } } } };\n`,
    );
    const { payload } = payloadOf(text);

    expect(payload.sheets.light["--loose__label"]).toEqual({
      letterSpacing: 2,
    });
  });

  it("refuses a hitSlop on a child or a variant, naming the key", async () => {
    await expect(
      render(
        `export const b = { name: "BHT__B", definition: { children: { label: { native: { hitSlop: 4 } } } } };\n`,
      ),
    ).rejects.toThrow(
      /BHT__B\.children\.label\.native\.hitSlop: hitSlop is valid on the root only/,
    );
    await expect(
      render(
        `export const b = { name: "BHT__B", definition: { variants: { v: { native: { hitSlop: 4 } } } } };\n`,
      ),
    ).rejects.toThrow(/BHT__B\.variants\.v\.native\.hitSlop/);
  });

  it("lets a native-hatch dp array and an explicit borderStyle through", async () => {
    const text = await render(
      `export const b = { name: "BHT__B", definition: { border: [1, "solid", "#000000"], borderStyle: "dashed", padding: "1rem", native: { padding: [4, 8], borderStyle: "dotted" } } };\n`,
    );
    const { payload } = payloadOf(text);

    expect(payload.sheets.light["root"]).toMatchObject({
      borderStyle: "dotted",
      paddingTop: 4,
      paddingRight: 8,
      paddingBottom: 4,
      paddingLeft: 8,
    });
  });
});

describe("overrides and direction on native (owner decisions on #568, 2026-11-19)", () => {
  const scratch = mkdtempSync(join(tmpdir(), "block-native-order-"));
  let count = 0;

  writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');
  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  const sheet = async (definition: string) => {
    count += 1;
    const file = join(scratch, `o${count}.block.ts`);

    writeFileSync(
      file,
      `export const o = { name: "BHT__O", definition: ${definition} };\n`,
    );
    const text = (await renderBlockOutputs(file))[
      nativePathFor(file)
    ] as string;

    return payloadOf(text).payload;
  };

  it("gives the contract's Button 0 on every side under iconOnly, over its md padding", async () => {
    const { payload } = payloadOf((await built("button")).text);
    const style = Object.assign(
      {},
      payload.sheets.light["--md"],
      payload.sheets.light["--iconOnly"],
    ) as Record<string, number>;

    expect(style).toMatchObject({
      paddingTop: 0,
      paddingRight: 0,
      paddingBottom: 0,
      paddingLeft: 0,
    });
    expect(Object.keys(style)).not.toContain("padding");
    expect(Object.keys(style)).not.toContain("paddingVertical");
    expect(Object.keys(style)).not.toContain("paddingHorizontal");
  });

  it("writes a shorthand in the native hatch as four sides too, so it overrides the entry's", async () => {
    const { sheets } = await sheet(
      '{ padding: "1rem", native: { padding: [4, 8] } }',
    );

    expect(sheets.light["root"]).toMatchObject({
      paddingTop: 4,
      paddingRight: 8,
      paddingBottom: 4,
      paddingLeft: 8,
    });
  });

  it("keeps the row on a flex base whose variant sets column", async () => {
    const { sheets } = await sheet(
      '{ display: "flex", variants: { stacked: { flexDirection: "column" } } }',
    );

    expect(sheets.light["root"]).toMatchObject({ flexDirection: "row" });
    expect(sheets.light["--stacked"]).toEqual({ flexDirection: "column" });
  });

  it("writes no row in a variant that adds display flex to a base that sets column", async () => {
    const { sheets } = await sheet(
      '{ flexDirection: "column", variants: { flexy: { display: "flex" } } }',
    );

    expect(sheets.light["--flexy"]).toEqual({ display: "flex" });
  });

  it("writes the row on a variant that adds display flex to a base that is not flex and sets no direction", async () => {
    const { sheets } = await sheet(
      '{ opacity: 1, variants: { flexy: { display: "flex" } } }',
    );

    expect(sheets.light["--flexy"]).toEqual({
      display: "flex",
      flexDirection: "row",
    });
  });
});
