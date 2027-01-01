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

const folder = scratchFolder();

afterAll(() => removeFolder(folder));

describe("converting a :focus followed by a :focus-visible", () => {
  it("converts both, with no rule left, and the built CSS keeps :focus-visible as the winner", async () => {
    const scss = `.F {
  display: flex;

  &:focus {
    outline: 1px solid red;
  }

  &:focus-visible {
    outline: 3px solid blue;
  }
}
`;
    const result = await convertFiles(
      folder,
      { "focus.module.scss": scss },
      "focus",
    );

    writeFileSync(result.blockPath, result.blockText);
    const css = await built(result.blockPath);

    expect(result.left).toBe(0);
    expect(result.blockText).toContain("focus:");
    expect(result.blockText).not.toContain('"&:focus"');
    expect(css.indexOf(".F:focus {")).toBeLessThan(
      css.indexOf(".F:focus-visible {"),
    );
    expect(
      differences(compiled(join(folder, "focus.module.scss")), css),
    ).toEqual([]);
  });

  const run = async (name: string, body: string) => {
    const scss = `.F {\n  display: flex;\n${body}}\n`;
    const result = await convertFiles(
      folder,
      { [`${name}.module.scss`]: scss },
      name,
    );

    writeFileSync(result.blockPath, result.blockText);

    return { result, css: await built(result.blockPath) };
  };
  const rule = (value: string) => `{\n    opacity: ${value};\n  }\n`;
  const order = (css: string, ...selectors: string[]): number[] =>
    selectors.map((selector) => css.indexOf(`${selector} {`));

  it("converts focus-visible values the universal subset can say, in the order hover, focus, focus-visible", async () => {
    const { result, css } = await run(
      "universal-ok",
      `  &:hover ${rule("0.7")}  &:focus ${rule("0.5")}  &:focus-visible ${rule("0.9")}`,
    );
    const at = order(css, ".F:hover", ".F:focus", ".F:focus-visible");

    expect(result.left).toBe(0);
    expect(at.every((n) => n >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("leaves a rule in the stylesheet for focus, focus-visible, hover, where the block would put hover first", async () => {
    const { result, css } = await run(
      "universal-hover-last",
      `  &:focus ${rule("0.5")}  &:focus-visible ${rule("0.9")}  &:hover ${rule("0.7")}`,
    );

    // hover wins on an element that is also focus-visible today; the block writes hover first
    expect(result.left).toBeGreaterThan(0);
    expect(css).not.toContain(".F:hover {");
  });

  it("leaves a rule in the stylesheet for focus, hover, focus-visible, where the block would put hover first", async () => {
    const { result, css } = await run(
      "universal-flip",
      `  &:focus ${rule("0.5")}  &:hover ${rule("0.7")}  &:focus-visible ${rule("0.9")}`,
    );

    expect(result.left).toBeGreaterThan(0);
    // the rule that stays is the later one the block would have written first
    expect(
      result.notes.some(
        (note) => note.level === "left" && note.message.includes(".F:hover"),
      ),
    ).toBe(true);
    expect(css).not.toContain(".F:hover {");
  });

  it.each([
    [
      "split-hover",
      `  &:hover {\n    opacity: 0.7;\n    color: blue;\n  }\n  &:focus {\n    color: red;\n  }\n  &:focus-visible ${rule("0.9")}`,
    ],
    [
      "split-longhand",
      `  &:hover {\n    border-top-width: 2px;\n    border-top-color: red;\n  }\n  &:focus {\n    border-top-color: blue;\n  }\n  &:focus-visible ${rule("0.9")}`,
    ],
    [
      "split-background",
      `  &:hover {\n    background-color: #eeeeee;\n    background-image: linear-gradient(red, blue);\n  }\n  &:focus {\n    background-image: none;\n  }\n  &:focus-visible ${rule("0.9")}`,
    ],
  ])(
    "converts hover, focus, focus-visible whole when a hover keeps a web-only value (%s): each state holds its own web",
    async (name, body) => {
      const { result, css } = await run(name, body);

      expect(result.left).toBe(0);
      expect(result.blockText).not.toContain('"&:');
      expect(
        differences(compiled(join(folder, `${name}.module.scss`)), css),
      ).toEqual([]);
    },
  );

  it("leaves the :focus when the stylesheet writes it before a :hover the block puts first, whatever the property", async () => {
    const { result, css } = await run(
      "gap",
      `  &:focus {\n    row-gap: 0.75rem;\n  }\n  &:hover {\n    gap: 0.25rem;\n  }\n`,
    );

    expect(result.left).toBeGreaterThan(0);
    expect(css).not.toContain(".F:hover {");
  });

  it.each([
    ["inset", "inset: 0", "top: 1rem"],
    ["border-radius", "border-radius: 4px", "border-top-left-radius: 8px"],
    ["flex-flow", "flex-flow: row wrap", "flex-wrap: nowrap"],
    ["line-height", "line-height: 1.5rem", "font: 700 1rem/2rem sans-serif"],
  ])(
    "leaves the :focus-visible when it is written before a :focus of %s and one of its longhands",
    async (name, shorthand, longhand) => {
      const { result, css } = await run(
        `wide-${name}`,
        `  &:focus-visible {\n    ${shorthand};\n  }\n  &:focus {\n    ${longhand};\n  }\n`,
      );

      expect(result.left).toBeGreaterThan(0);
      expect(css).not.toContain(".F:focus {");
    },
  );
});
