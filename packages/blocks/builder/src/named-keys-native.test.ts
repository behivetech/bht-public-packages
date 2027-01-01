import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { afterAll, describe, expect, it } from "vitest";
import { createNativeBlock } from "../../core/src/native-runtime.js";
import { resolveBlock } from "../../core/src/resolve-block.native.js";
import type { AnyBlock } from "../../core/src/types.js";
import {
  buildBlockFileWithReport,
  nativePathFor,
  renderBlockOutputs,
} from "./build-file.js";

/*
 * What the native plan and the build report do with the named keys of contract 984 (section 3): the states native knows
 * (hover, focusVisible, pressed, and disabled and invalid from the node's a11y) hold a rule, the others and every
 * pseudo-element but placeholder and selection are ignored and listed, and `inside` is ignored and listed.
 */

const scratch = mkdtempSync(join(tmpdir(), "block-named-native-"));

writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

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

const SOURCE = `export const demo = { name: "BHT__Named", definition: {
  opacity: 1,
  states: {
    hover: { opacity: 0.9, unless: { states: ["disabled"] } },
    focus: { opacity: 0.8 },
    disabled: { opacity: 0.4 },
    pressed: { opacity: 0.7, states: { hover: { opacity: 0.6 } } },
    invalid: { opacity: 0.35 },
  },
  pseudo: {
    after: { opacity: 0.2, web: { content: '""' } },
    placeholder: { color: "#555555" },
  },
  children: {
    row: {
      opacity: 1,
      nth: { "3n+2": { opacity: 0.5 }, lastOfMany: { opacity: 0.3 } },
    },
  },
} };\n`;

const selectionFile = join(scratch, "selection.block.ts");

writeFileSync(
  selectionFile,
  `export const demo = { name: "BHT__Selection", definition: { pseudo: { selection: { color: "#336699" } } } };\n`,
);
const renderedSelection = await renderBlockOutputs(selectionFile);

describe("the native output of the named keys", async () => {
  const file = join(scratch, "named.block.ts");

  writeFileSync(file, SOURCE);
  const outputs = await renderBlockOutputs(file);
  const native = nativeBlockOf(outputs[nativePathFor(file)] as string);
  const root = (states: Record<string, boolean>, a11y?: object) =>
    resolveBlock(
      native,
      {} as never,
      { states, ...(a11y ? { a11y } : {}) } as never,
    ).root.style;

  it("holds a hover rule unless the state it excludes is on", () => {
    expect(root({ hover: true })).toContainEqual(
      expect.objectContaining({ opacity: 0.9 }),
    );
    expect(root({ hover: true }, { disabled: true })).not.toContainEqual(
      expect.objectContaining({ opacity: 0.9 }),
    );
  });

  it("holds a nested state only while the whole chain holds", () => {
    expect(root({ pressed: true })).toContainEqual(
      expect.objectContaining({ opacity: 0.7 }),
    );
    expect(root({ pressed: true })).not.toContainEqual(
      expect.objectContaining({ opacity: 0.6 }),
    );
    expect(root({ pressed: true, hover: true })).toContainEqual(
      expect.objectContaining({ opacity: 0.6 }),
    );
  });

  it("takes disabled and invalid from the node's a11y, never from the caller's states", () => {
    const opacities = (style: unknown) =>
      (style as { opacity?: number }[]).map((entry) => entry.opacity);

    expect(opacities(root({}, { disabled: true }))).toContain(0.4);
    expect(opacities(root({ disabled: true }))).not.toContain(0.4);
    // a hover rule that excludes disabled is off while the a11y says disabled
    expect(opacities(root({ hover: true }, { disabled: true }))).not.toContain(
      0.9,
    );
    expect(opacities(root({ hover: true }))).toContain(0.9);
    expect(opacities(root({}, { invalid: true }))).toContain(0.35);
    expect(opacities(root({ invalid: true }))).not.toContain(0.35);
  });

  it("matches an nth formula and lastOfMany by position", () => {
    const at = (index: number, count: number) =>
      resolveBlock(native, {} as never).child(
        "row" as never,
        { position: { index, count } } as never,
      ).style;
    const has = (style: unknown, opacity: number) =>
      (style as { opacity?: number }[]).some(
        (entry) => entry.opacity === opacity,
      );

    expect(has(at(1, 4), 0.5)).toBe(true);
    expect(has(at(2, 4), 0.5)).toBe(false);
    expect(has(at(4, 7), 0.5)).toBe(true);
  });

  it("passes the placeholder and selection colors as props", () => {
    const props = resolveBlock(native, {} as never).root as unknown as {
      placeholderTextColor?: string;
      selectionColor?: string;
    };
    const withSelection = nativeBlockOf(
      renderedSelection[nativePathFor(selectionFile)] as string,
    );
    const selected = resolveBlock(withSelection, {} as never)
      .root as unknown as { selectionColor?: string };

    expect(props.placeholderTextColor).toBe("#555555");
    expect(selected.selectionColor).toBe("#336699");
  });

  it("ignores a state native does not know, and lists it", async () => {
    expect(root({ focus: true })).toHaveLength(1);
    const { report } = await buildBlockFileWithReport(file);
    const text = report.map((line) => line.replace(`${file}: `, ""));

    expect(text.some((line) => line.includes("states.focus"))).toBe(true);
    expect(text.some((line) => line.includes("pseudo.after"))).toBe(true);
  });
});

describe("inside on native", () => {
  it("is ignored and listed in the build report", async () => {
    const other = join(scratch, "other.block.ts");
    const file = join(scratch, "inside.block.ts");

    writeFileSync(
      other,
      `export const other = { name: "BHT__Other", definition: { variants: { print: {} } } };\n`,
    );
    writeFileSync(
      file,
      `import { other } from "./other.block";\nexport const demo = { name: "BHT__Inside", definition: { opacity: 1, inside: [{ block: other, variant: "print", opacity: 0.5 }] } };\n`,
    );
    const { report } = await buildBlockFileWithReport(file);
    const outputs = await renderBlockOutputs(file);
    const native = nativeBlockOf(outputs[nativePathFor(file)] as string);
    const style = resolveBlock(native, {} as never).root.style as {
      opacity?: number;
    }[];

    expect(report.some((line) => line.includes("inside"))).toBe(true);
    expect(style.every((entry) => entry.opacity !== 0.5)).toBe(true);
  });
});

describe("a mistyped name in native.states", () => {
  it("fails the build, naming it, and never drops it", async () => {
    const bad = join(scratch, "bad.block.ts");

    writeFileSync(
      bad,
      `export const demo = { name: "BHT__Bad", definition: { native: { states: { presed: { opacity: 0.5 } } } } };\n`,
    );

    await expect(renderBlockOutputs(bad)).rejects.toThrow("presed");
  });
});
