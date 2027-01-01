import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { afterAll, describe, expect, it } from "vitest";
import { createNativeBlock } from "../../core/src/native-runtime.js";
import { resolveBlock } from "../../core/src/resolve-block.native.js";
import type { AnyBlock } from "../../core/src/types.js";
import {
  buildBlockFileWithReport,
  cssPathFor,
  nativePathFor,
  renderBlockOutputs,
} from "./build-file.js";
import { compileBlock } from "./rules.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(HERE, "__fixtures__/states.block.ts");

/** The block a generated native module makes, with `StyleSheet` and `createNativeBlock` stood in. */
const nativeBlockOf = (text: string): AnyBlock => {
  const code = ts.transpileModule(text.replace(/^import .*$/gm, ""), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  let made: unknown;
  const styleSheet = { create: <T>(styles: T): T => styles };
  const create = (name: string, payload: object) => {
    made = createNativeBlock(name, payload as never);

    return made;
  };

  // runs the generated module under test, with its two imports stood in
  new Function("exports", "__bhtStyleSheet", "__bhtCreateNativeBlock", code)(
    {},
    styleSheet,
    create,
  );

  return made as AnyBlock;
};

const outputs = await renderBlockOutputs(FIXTURE);
const css = outputs[cssPathFor(FIXTURE)] as string;
const native = nativeBlockOf(outputs[nativePathFor(FIXTURE)] as string);

describe("the web CSS of states, nth, media and the web hatch", () => {
  it("writes a node's declarations, then its nth, states, web selector blocks and media, in that order", () => {
    const order = [
      ".BHT__StatesList {\n  display: flex;",
      ".BHT__StatesList:hover {",
      ".BHT__StatesList:active {",
      ".BHT__StatesList::after {",
      ".BHT__StatesList:hover,\n.BHT__StatesList:focus-visible {",
      "@media (min-width: 48rem) {\n  .BHT__StatesList {",
      ".BHT__StatesList__row {",
    ].map((text) => css.indexOf(text));

    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("writes the children a state nests under the state's selector, after the state's own rule", () => {
    expect(css).toMatch(
      /\.BHT__StatesList:hover \{[^}]*\}\n\n\.BHT__StatesList:hover \.BHT__StatesList__title \{\n {2}opacity: 0\.6;/,
    );
    expect(css).toContain(
      ".BHT__StatesList--dense.BHT__StatesList:hover .BHT__StatesList__title {",
    );
    expect(css).toContain("::placeholder");
  });

  it("wraps a media entry in the breakpoint's @media, smallest first whatever order they were written in", () => {
    const queries = [...css.matchAll(/@media ([^{]+) \{/g)].map(
      (match) => match[1],
    );

    expect(queries.slice(0, 3)).toEqual([
      "(min-width: 48rem)",
      "(min-width: 64rem)",
      "(prefers-reduced-motion: reduce)",
    ]);
    expect(css).toMatch(
      /@media \(min-width: 48rem\) \{\n {2}\.BHT__StatesList \{\n {4}padding: 1\.5rem;/,
    );
  });

  it("writes the structural selectors of nth, the vendor-prefixed property and the keyframes with a comma list", () => {
    expect(css).toContain(".BHT__StatesList__row:not(:first-child) {");
    expect(css).toContain(".BHT__StatesList__row:last-child {");
    expect(css).toContain(
      ".BHT__StatesList--dense .BHT__StatesList__row:nth-child(odd) {",
    );
    expect(css).toContain("-webkit-line-clamp: 2;");
    expect(css).toMatch(/@keyframes list-fade \{\n {2}0%,\n {2}100% \{/);
  });
});

describe("what the web builder refuses in a media entry or a vendor property", () => {
  const compile = (definition: Record<string, unknown>) =>
    compileBlock("BHT__Demo", definition, "demo.block.ts");

  it("writes a vendor-prefixed property in both spellings, a line clamp as a count and other numbers as px", () => {
    const out = compile({
      web: {
        WebkitLineClamp: 3,
        "-webkit-box-orient": "vertical",
        MozAppearance: "none",
        WebkitMarginStart: 4,
      },
    });

    expect(out.rules[0]?.declarations).toEqual([
      "-webkit-line-clamp: 3",
      "-webkit-box-orient: vertical",
      "-moz-appearance: none",
      "-webkit-margin-start: 4px",
    ]);
  });

  it("refuses a vendor name that is not a property", () => {
    expect(() => compile({ web: { "-webkit-": 1 } })).toThrow(
      "is not a property name",
    );
    expect(() => compile({ web: { Webkit: 1 } })).toThrow(
      "is not a property name",
    );
  });

  it("writes keyframe selectors that are comma lists", () => {
    const out = compile({
      web: {
        "@keyframes k": { "0%, 50%": { opacity: 0 }, to: { opacity: 1 } },
      },
    });

    expect(out.keyframes[0]?.frames.map((frame) => frame.key)).toEqual([
      "0%, 50%",
      "to",
    ]);
  });
});

describe("the native output of states, nth and media, read by the native resolver", () => {
  it("keeps a state's entry out of the style until the state holds, then adds it after the base", () => {
    const base = resolveBlock(native, {} as never);
    const hovered = resolveBlock(native, {} as never, {
      states: { hover: true },
    });
    const pressed = resolveBlock(native, {} as never, {
      states: { pressed: true },
    });

    expect(base.root.style).toHaveLength(1);
    expect(hovered.root.style).toHaveLength(2);
    expect(hovered.root.style[1]).toMatchObject({
      backgroundColor: expect.any(String),
    });
    // the universal pressed and the native-only pressed are one entry, the native one written over it
    expect(pressed.root.style).toHaveLength(2);
    expect(pressed.root.style[1]).toMatchObject({ opacity: 0.5 });
  });

  it("matches nth on a child by its position", () => {
    const { child } = resolveBlock(native, {} as never);
    const at = (index: number) =>
      child("row" as never, { position: { index, count: 3 } } as never).style;

    expect(at(0)).toHaveLength(1);
    expect(at(1)).toContainEqual(
      expect.objectContaining({ borderTopWidth: 1 }),
    );
    expect(at(2)).toContainEqual(
      expect.objectContaining({ borderTopWidth: 1 }),
    );
    expect(at(2)).toContainEqual(expect.objectContaining({ marginBottom: 0 }));
    expect(at(0)).not.toContainEqual(
      expect.objectContaining({ borderTopWidth: 1 }),
    );
  });

  it("applies a breakpoint from its width and reduced motion from the setting, in the web's order", () => {
    const at = (width: number, reducedMotion = false) =>
      resolveBlock(native, {} as never, { width, reducedMotion }).root.style;

    expect(at(390)).toHaveLength(1);
    expect(at(768)).toHaveLength(2);
    expect(at(1024)).toHaveLength(3);
    expect(at(1024)[2]).toMatchObject({ paddingTop: 32 });
    expect(at(1024, true)).toHaveLength(4);
    expect(at(1023)[1]).toMatchObject({ paddingTop: 24 });
  });

  it("restyles a child while the root's state holds, with the entry the builder named for it", () => {
    const hovered = resolveBlock(native, {} as never, {
      states: { hover: true },
    });
    const title = (blockStyle: ReturnType<typeof resolveBlock>) =>
      blockStyle.child("title" as never).style;

    expect(title(resolveBlock(native, {} as never))).toHaveLength(1);
    expect(title(hovered)).toHaveLength(2);
    expect(title(hovered)[1]).toEqual({ opacity: 0.6 });
    // the dense variant's hover over the base's, as `.Root--dense.Root:hover .Root__title` beats `.Root:hover .Root__title`
    const dense = resolveBlock(native, { dense: true } as never, {
      states: { hover: true },
    });

    expect(title(dense).at(-1)).toEqual({ opacity: 1 });
  });

  it("returns ::placeholder and ::selection colors as props of the child, which the web writes as pseudo-elements", () => {
    const field = resolveBlock(native, {} as never).child("field" as never);

    expect(field.placeholderTextColor).toBe("#474747");
    expect(field.selectionColor).toBe("#64558f");
    expect(field.style).toEqual([]);
  });

  it("ranks a variant's states over the base's, as .Root--v.Root:hover beats .Root:hover", () => {
    const { root } = resolveBlock(native, { dense: true } as never, {
      states: { hover: true },
    });

    expect(root.style.at(-1)).toMatchObject({ opacity: 1 });
  });
});

describe("the report of the escape hatches", () => {
  const scratch = mkdtempSync(join(tmpdir(), "block-report-"));

  writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');

  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  it("lists every web declaration, every selector it writes, every keyframes and every native key", async () => {
    const file = join(scratch, "report.block.ts");

    writeFileSync(
      file,
      `export const demo = { name: "BHT__Report", definition: {
        web: { cursor: "pointer", "&:hover, &:focus-visible": { opacity: 1 }, "@keyframes k": { to: { opacity: 1 } } },
        native: { elevation: 1, hitSlop: 4, states: { pressed: { opacity: 0.5 } } },
        states: { hover: { color: "#000000" } },
        children: { a: { web: { "&::before": { content: '""' } }, states: { hover: { color: "#111111" } } } },
        variants: { v: { nth: { first: { fontSize: "1rem" } } } },
      } };\n`,
    );
    const { report } = await buildBlockFileWithReport(file);
    const text = report.map((line) => line.replace(`${file}: `, ""));

    expect(text).toEqual([
      "BHT__Report.web.cursor: a web-only declaration (skipped on native)",
      "BHT__Report.web.&:hover, &:focus-visible: writes the selector .BHT__Report:hover, .BHT__Report:focus-visible (skipped on native)",
      "BHT__Report.web.@keyframes k: @keyframes k is written to the CSS; native has no keyframes (skipped on native)",
      "BHT__Report.native.elevation: a native-only style (not in the CSS)",
      "BHT__Report.native.hitSlop: a native-only prop (not in the CSS)",
      "BHT__Report.native.states: a native-only state rule (not in the CSS)",
      "BHT__Report.states.hover.color: a text property under states: children do not inherit it on native (contract 5.4)",
      "BHT__Report.children.a.web.&::before: writes the selector .BHT__Report__a::before (skipped on native)",
      "BHT__Report.variants.v.nth.first.fontSize: a text property under nth: children do not inherit it on native (contract 5.4)",
    ]);
  });

  it("says a base ::placeholder color is a prop on native and a variant's is skipped", async () => {
    const file = join(scratch, "mapped.block.ts");

    writeFileSync(
      file,
      `export const demo = { name: "BHT__Mapped", definition: {
        web: { "&::placeholder": { color: "#111111" } },
        variants: { v: { web: { "&::placeholder": { color: "#222222" } } } },
      } };\n`,
    );
    const text = (await buildBlockFileWithReport(file)).report.map((line) =>
      line.replace(`${file}: `, ""),
    );

    expect(text).toEqual([
      "BHT__Mapped.web.&::placeholder: writes the selector .BHT__Mapped::placeholder; its color is the placeholderTextColor prop on native",
      "BHT__Mapped.variants.v.web.&::placeholder: writes the selector .BHT__Mapped--v.BHT__Mapped::placeholder (skipped on native)",
    ]);
  });

  it("lists each web declaration under reducedMotion, on the root, a child and a variant (#578)", async () => {
    const file = join(scratch, "motion-report.block.ts");

    writeFileSync(
      file,
      `export const demo = { name: "BHT__Motion", definition: {
        media: { reducedMotion: { opacity: 1, web: { transition: "none" } } },
        children: { a: { media: { reducedMotion: { web: { animation: "none" } } } } },
        variants: { v: { media: { reducedMotion: { web: { animation: "none" } } } } },
      } };\n`,
    );
    const { report } = await buildBlockFileWithReport(file);
    const text = report.map((line) => line.replace(`${file}: `, ""));
    const note =
      "a web-only declaration under reducedMotion (skipped on native: the renderer reads the accessibility setting)";

    expect(text).toEqual([
      `BHT__Motion.media.reducedMotion.web.transition: ${note}`,
      `BHT__Motion.children.a.media.reducedMotion.web.animation: ${note}`,
      `BHT__Motion.variants.v.media.reducedMotion.web.animation: ${note}`,
    ]);
  });

  it("skips a ::placeholder color that is not a universal color, with a report line, and still builds the file", async () => {
    const file = join(scratch, "current.block.ts");

    writeFileSync(
      file,
      `export const demo = { name: "BHT__Current", definition: {
        children: { field: { web: {
          "&::placeholder": { color: "currentColor" },
          "&::selection": { backgroundColor: "color-mix(in srgb, red 50%, blue)" },
        } } },
      } };\n`,
    );
    const { report } = await buildBlockFileWithReport(file);
    const text = report.map((line) => line.replace(`${file}: `, ""));
    const native = nativeBlockOf(
      (await renderBlockOutputs(file))[nativePathFor(file)] as string,
    );

    expect(text).toEqual([
      "BHT__Current.children.field.web.&::placeholder: writes the selector .BHT__Current__field::placeholder (skipped on native: color is not a universal color, so there is no placeholderTextColor)",
      "BHT__Current.children.field.web.&::selection: writes the selector .BHT__Current__field::selection (skipped on native: backgroundColor is not a universal color, so there is no selectionColor)",
    ]);
    expect(resolveBlock(native, {} as never).child("field" as never)).toEqual({
      style: [],
    });
  });

  it("reports nothing for a block with no hatch", async () => {
    const file = join(scratch, "plain.block.ts");

    writeFileSync(
      file,
      `export const demo = { name: "BHT__Plain", definition: { opacity: 1 } };\n`,
    );

    expect((await buildBlockFileWithReport(file)).report).toEqual([]);
  });
});
