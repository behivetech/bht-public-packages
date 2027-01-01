import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  built,
  compiled,
  convertFiles,
  differences,
  removeFolder,
  scratchFolder,
} from "./test-support.js";

/*
 * `block convert` writes the named keys of contract 984 (`pseudo`, the extended `states`, `unless`, `nth` formulas) for
 * the selectors it used to write as selector keys, and proves each with the before-and-after comparison.
 */

const folder = scratchFolder();

afterAll(() => removeFolder(folder));

const run = async (name: string, body: string) => {
  const scss = `.N {\n  display: flex;\n${body}}\n`;
  const result = await convertFiles(
    folder,
    { [`${name}.module.scss`]: scss },
    name,
  );

  writeFileSync(result.blockPath, result.blockText);

  return { result, css: await built(result.blockPath), name };
};
const same = (name: string, css: string) =>
  differences(compiled(join(folder, `${name}.module.scss`)), css);

describe("converting a node's own pseudo-elements and states", () => {
  it("writes &::after as pseudo.after, with its content in the entry's web", async () => {
    const { result, css, name } = await run(
      "after",
      `  &::after {\n    content: "";\n    opacity: 0.5;\n  }\n`,
    );

    expect(result.left).toBe(0);
    expect(result.blockText).toContain("pseudo: {");
    expect(result.blockText).toContain("after:");
    expect(result.blockText).not.toContain('"&::after"');
    expect(same(name, css)).toEqual([]);
  });

  it("writes &:disabled as states.disabled", async () => {
    const { result, css, name } = await run(
      "disabled",
      `  &:disabled {\n    opacity: 0.4;\n    cursor: not-allowed;\n  }\n`,
    );

    expect(result.left).toBe(0);
    expect(result.blockText).toContain("disabled:");
    expect(result.blockText).not.toContain('"&:disabled"');
    expect(same(name, css)).toEqual([]);
  });

  it("writes &:hover:not(:disabled) as states.hover with an unless", async () => {
    const { result, css, name } = await run(
      "unless",
      `  &:hover:not(:disabled) {\n    opacity: 0.9;\n  }\n`,
    );

    expect(result.left).toBe(0);
    expect(result.blockText).toContain("unless:");
    expect(result.blockText).toContain('states: ["disabled"]');
    expect(result.blockText).not.toContain("&:hover");
    expect(same(name, css)).toEqual([]);
  });

  it("writes a state's own pseudo-element under the state", async () => {
    const { result, css, name } = await run(
      "state-pseudo",
      `  &:hover {\n    opacity: 0.9;\n  }\n  &:hover::after {\n    content: "";\n  }\n`,
    );

    expect(result.left).toBe(0);
    expect(result.blockText).not.toContain('"&:hover::after"');
    expect(same(name, css)).toEqual([]);
  });

  it("writes an nth formula and lastOfMany as nth keys", async () => {
    const { result, css, name } = await run(
      "nth",
      `  &:nth-child(3n + 2) {\n    opacity: 0.5;\n  }\n  &:last-child:not(:only-child) {\n    opacity: 0.6;\n  }\n`,
    );

    expect(result.left).toBe(0);
    expect(result.blockText).toContain('"3n+2"');
    expect(result.blockText).toContain("lastOfMany");
    expect(same(name, css)).toEqual([]);
  });

  it("leaves the second rule of a state written under another condition, saying a state has one unless", async () => {
    const { result, css } = await run(
      "two-conditions",
      `  &:hover {\n    opacity: 0.9;\n  }\n  &:hover:not(:disabled) {\n    opacity: 0.8;\n  }\n`,
    );

    expect(result.left).toBe(1);
    expect(
      result.notes.some(
        (note) =>
          note.level === "left" && note.message.includes("one `unless`"),
      ),
    ).toBe(true);
    expect(css).not.toContain(":not(:disabled)");
  });

  it("declares a modifier the stylesheet only excludes, so unless names a variant the block has", async () => {
    const { result, css, name } = await run(
      "unless-variant",
      `  &:hover:not(.N--busy) {\n    opacity: 0.9;\n  }\n`,
    );

    expect(result.left).toBe(0);
    expect(result.blockText).toContain('variants: ["busy"]');
    expect(result.blockText).toMatch(/variants: \{\s*busy:/);
    expect(same(name, css)).toEqual([]);
  });

  it("leaves a child's state under a :not() of a modifier of the root, which the web would always match", async () => {
    const { result } = await run(
      "child-unless-variant",
      `  &__icon:hover:not(.N--busy) {\n    opacity: 0.9;\n  }\n`,
    );

    expect(result.left).toBe(1);
    expect(
      result.notes.some((note) =>
        note.message.includes("on the root and on a variant only"),
      ),
    ).toBe(true);
  });

  it("leaves :root:has(.N) in the stylesheet and says a block never sets anything on the document root", async () => {
    const { result } = await run(
      "root-has",
      `}\n:root:has(.N) {\n  page: sheet;\n`,
    );

    expect(result.left).toBeGreaterThan(0);
    expect(
      result.notes.some((note) => note.message.includes("a block never does")),
    ).toBe(true);
  });
});
