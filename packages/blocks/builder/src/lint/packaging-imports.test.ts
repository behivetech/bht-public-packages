import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { importsOf } from "./packaging-imports.ts";
import { checkPackaging } from "./packaging.ts";

describe("importsOf: every way a file loads a module", () => {
  const specifiers = (text: string, name = "card.native.tsx") =>
    importsOf(name, text).map(({ specifier }) => specifier);

  it("reads import and export declarations, and leaves out the ones that load nothing", () => {
    assert.deepEqual(
      specifiers(`
        import { card } from "./card.block";
        import type { CardProps } from "./card";
        import { type Size } from "./sizes";
        export { Card } from "./card.native";
        export type { Tone } from "./tones";
        import "./side-effect";
      `),
      ["./card.block", "./card.native", "./side-effect"],
    );
  });

  it("reads import(), require() and import = require(), wherever they are written", () => {
    assert.deepEqual(
      specifiers(`
        import legacy = require("./legacy.block");
        const lazy = () => import("./lazy.block");
        export const load = async () => {
          if (ready) {
            const { css } = await import(\`./nested.css\`);
            return [css, require("./required.block")];
          }
        };
      `),
      ["./legacy.block", "./lazy.block", "./nested.css", "./required.block"],
    );
  });

  it("gives the line of the statement or call that loads the module", () => {
    assert.deepEqual(
      importsOf(
        "card.native.tsx",
        [
          "import {",
          "  card,",
          '} from "./card.block";',
          "",
          'const lazy = () => import("./lazy.block");',
        ].join("\n"),
      ),
      [
        { specifier: "./card.block", line: 1 },
        { specifier: "./lazy.block", line: 5 },
      ],
    );
  });

  it("takes no import from a comment, a string, a type-only import = require or a path built at run time", () => {
    assert.deepEqual(
      specifiers(`
        // import("./commented.block")
        /* require("./also-commented.block") */
        const text = 'import("./in-a-string.block")';
        import type old = require("./type-only.block");
        const load = (name: string) => import(name);
        const other = (name: string) => require(\`./\${name}.block\`);
      `),
      [],
    );
  });

  it("does not read a method called require or import as a load", () => {
    assert.deepEqual(
      specifiers(`
        loader.require("./method.block");
        loader.import("./method.block");
      `),
      [],
    );
  });
});

describe("checkPackaging: a module loaded by a call", () => {
  const WEB_ONLY = JSON.stringify({
    name: "@behivetech/atoms.card",
    blocks: { native: false },
  });
  const BLOCK = `
    import { defineBlock } from "@behivetech/blocks.core";

    export const card = defineBlock("BHT__Card", { display: "flex" });
  `;
  const WORKSPACE = {
    "@behivetech/atoms.card": { name: "@behivetech/atoms.card" },
    "@behivetech/atoms.link": {
      name: "@behivetech/atoms.link",
      blocks: { native: false },
    },
  };
  const context = {
    workspacePackage: (name: string) =>
      (WORKSPACE as Record<string, { name: string }>)[name],
  };
  const rulesOf = (files: Record<string, string>) =>
    checkPackaging(files, context).map(({ file, line, rule }) => ({
      file,
      line,
      rule,
    }));

  for (const [form, load] of [
    ["import()", 'const load = () => import("./card.block");'],
    ["require()", 'const { card } = require("./card.block");'],
    ["import = require()", 'import blocks = require("./card.block");'],
  ]) {
    it(`fails a native file that loads a web-only block with ${form}`, () => {
      assert.deepEqual(
        rulesOf({
          "card.block.ts": BLOCK,
          "card.native.tsx": `import { View } from "react-native";\n${load}`,
          "package.json": WEB_ONLY,
        }),
        [
          {
            file: "card.native.tsx",
            line: 2,
            rule: "web-only-block-in-native",
          },
        ],
      );
    });
  }

  it("fails a native file that loads a web-only package with import()", () => {
    assert.deepEqual(
      rulesOf({
        "card.native.tsx": `
          export const loadLink = () => import("@behivetech/atoms.link");
        `,
        "package.json": JSON.stringify({ name: "@behivetech/atoms.card" }),
      }),
      [
        {
          file: "card.native.tsx",
          line: 2,
          rule: "web-only-block-in-native",
        },
      ],
    );
  });

  it("fails another package's stylesheet loaded with import() or require()", () => {
    assert.deepEqual(
      rulesOf({
        "panel.tsx": [
          'const styles = () => import("@behivetech/atoms.card/card.block.css");',
          'require("../card/card.block.css");',
        ].join("\n"),
        "package.json": JSON.stringify({ name: "@behivetech/atoms.panel" }),
      }),
      [
        { file: "panel.tsx", line: 1, rule: "cross-package-css" },
        { file: "panel.tsx", line: 2, rule: "cross-package-css" },
      ],
    );
  });

  it("passes the package's own stylesheet and a third-party one, however they are loaded", () => {
    assert.deepEqual(
      rulesOf({
        "card.tsx": [
          'const own = () => import("./card.block.css");',
          'const theirs = () => import("some-library/styles.css");',
        ].join("\n"),
        "package.json": JSON.stringify({ name: "@behivetech/atoms.card" }),
      }),
      [],
    );
  });
});
