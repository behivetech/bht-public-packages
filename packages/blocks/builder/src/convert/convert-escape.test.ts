import ts from "typescript";
import { afterAll, describe, expect, it } from "vitest";
import { emitBlock } from "./emit.js";
import { newModel } from "./model.js";
import { convertFiles, removeFolder, scratchFolder } from "./test-support.js";

/*
 * What the converter writes into the block file is code, so every piece of the stylesheet's text it copies is
 * encoded for the place it lands in. A value that ends in a backslash must not close the template that holds it,
 * and a stylesheet name must not start a line of code. The block file is read as a program, never run.
 */

const folder = scratchFolder();

afterAll(() => removeFolder(folder));

const CALLS = new Set(["defineBlock", "hook"]);

/** What the file does at its top level and the calls it makes, read from its syntax tree. */
const read = (text: string) => {
  const file = ts.createSourceFile("block.ts", text, ts.ScriptTarget.Latest);
  const calls: string[] = [];
  const tags: string[] = [];
  const strings: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node)) {
      calls.push(node.expression.getText(file));
    }
    if (ts.isTaggedTemplateExpression(node)) {
      tags.push(node.tag.getText(file));
    }
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
      strings.push(node.text);
    }
    ts.forEachChild(node, visit);
  };

  visit(file);

  return {
    plain: file.statements.every(
      (statement) =>
        ts.isImportDeclaration(statement) || ts.isVariableStatement(statement),
    ),
    calls,
    tags,
    strings,
    diagnostics: (file as unknown as { parseDiagnostics: unknown[] })
      .parseDiagnostics,
  };
};

const INJECTION = 'string.unquote("+ /[[]/ + process.exit(77) }}}}}});//] ")';

describe("the text of a stylesheet written into a block file", () => {
  it("keeps a value that ends in a backslash a string, so the next value never becomes code", async () => {
    const name = "escape-value";
    const result = await convertFiles(
      folder,
      {
        [`${name}.module.scss`]: `@use "sass:string";
.F {
  display: flex;
  &:hover { .F__x {
    background-image: linear-gradient(var(--md-sys-color-primary), red) \\ ;
    border-image: ${INJECTION} var(--md-sys-color-primary);
  } }
  &__x { color: red; }
}
`,
      },
      name,
    );
    const code = read(result.blockText);

    expect(code.diagnostics).toEqual([]);
    expect(code.plain).toBe(true);
    expect(code.calls.every((call) => CALLS.has(call))).toBe(true);
    expect(code.strings.some((text) => text.includes("process.exit(77)"))).toBe(
      true,
    );
  });

  it.each([
    ["a backtick", 'url("a`b")'],
    ["a dollar and a brace", 'url("a${b}")'],
    ["a backslash", 'url("a\\\\b")'],
  ])(
    "writes %s in a value as text, never as template syntax",
    async (label, piece) => {
      const name = `escape-${label.replace(/\W+/g, "-")}`;
      const result = await convertFiles(
        folder,
        {
          [`${name}.module.scss`]: `.F {\n  &__x { background-image: ${piece}, linear-gradient(var(--md-sys-color-primary), red); }\n}\n`,
        },
        name,
      );
      const code = read(result.blockText);

      expect(code.diagnostics).toEqual([]);
      expect(code.calls.every((call) => CALLS.has(call))).toBe(true);
      expect(code.plain).toBe(true);
    },
  );

  it("writes the stylesheet's name as one string in the header, whatever it holds", () => {
    const text = emitBlock(
      newModel(),
      "f",
      "F",
      "x.module.scss\nprocess.exit(77);\u2028process.exit(78);",
    );
    const code = read(text);

    expect(code.diagnostics).toEqual([]);
    expect(code.calls).toEqual(["defineBlock"]);
    expect(text.split("\n")[0]).toContain("\\n");
    expect(
      text.split(/[\n\u2028\u2029]/)[0]?.startsWith("// Converted from"),
    ).toBe(true);
  });

  it("refuses a stylesheet name that is no plain file name, since the name is written into import paths", async () => {
    const name = "bad'name";

    await expect(
      convertFiles(
        folder,
        { [`${name}.module.scss`]: ".F { color: red; }\n" },
        name,
      ),
    ).rejects.toThrow(/rename it/);
  });
});
