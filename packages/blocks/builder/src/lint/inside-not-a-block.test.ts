import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { checkBlockFolder } from "./conventions.ts";

/*
 * `inside` names another block by its definition (contract 984, 3.7): the `block` of an entry is a block definition
 * imported into the file, from a block file of the package or from a package it declares.
 */

const component = `
  import "./card.block.css";
  import { useBlock } from "@behivetech/blocks.core";
  import { card } from "./card.block.web";

  export const Card = ({ className, styles }) => {
    const [rootProps] = useBlock(card, {}, { className, styles });

    return <div {...rootProps} />;
  };
`;

const blockWith = (imports: string, inside: string): string => `
  import { defineBlock } from "@behivetech/blocks.core";
  ${imports}

  export const card = defineBlock("BHT__Card", {
    display: "flex",
    inside: ${inside},
  });
`;

const lint = (imports: string, inside: string, context = {}) =>
  checkBlockFolder(
    {
      "card.block.ts": blockWith(imports, inside),
      "card.tsx": component,
    },
    { folder: "src/card", ...context },
  ).filter(({ rule }) => rule === "inside-not-a-block");

describe("inside-not-a-block", () => {
  it("accepts a block definition imported from a block file of the package or of a declared dependency", () => {
    assert.deepEqual(
      lint(
        `import { sheet } from "../sheet/sheet.block";`,
        `[{ block: sheet, variant: "print", opacity: 1 }]`,
        { inPackage: "src/card" },
      ),
      [],
    );
    assert.deepEqual(
      lint(
        `import { sheet } from "@behivetech/other/sheet.block";`,
        `[{ block: sheet, variant: "print", opacity: 1 }]`,
        {
          manifest: {
            name: "x",
            dependencies: { "@behivetech/other": "workspace:*" },
          },
        },
      ),
      [],
    );
  });

  it.each([
    ["a string", ``, `[{ block: "BHT__Sheet", variant: "print" }]`],
    [
      "a name written in the file",
      `const sheet = { name: "BHT__Sheet", definition: {} };`,
      `[{ block: sheet, variant: "print" }]`,
    ],
    ["a computed value", ``, `[{ block: pick(), variant: "print" }]`],
    [
      "an import that is not a block file",
      `import { sheet } from "../sheet/helpers";`,
      `[{ block: sheet, variant: "print" }]`,
    ],
    [
      "the module the builder wrote",
      `import { sheet } from "../sheet/sheet.block.web";`,
      `[{ block: sheet, variant: "print" }]`,
    ],
    [
      "a type-only import",
      `import type { sheet } from "../sheet/sheet.block";`,
      `[{ block: sheet, variant: "print" }]`,
    ],
  ])("fails %s, naming the entry and its line", (_what, imports, inside) => {
    const found = lint(imports, inside);

    assert.equal(found.length, 1);
    assert.match(
      found[0]?.message ?? "",
      /BHT__Card\.inside\[0\] \(variant "print"\):/,
    );
    assert.ok((found[0]?.line ?? 0) > 1);
  });

  it("fails a package the file's package does not declare", () => {
    const found = lint(
      `import { sheet } from "@behivetech/other/sheet.block";`,
      `[{ block: sheet, variant: "print" }]`,
      { manifest: { name: "x", dependencies: {} } },
    );

    assert.equal(found.length, 1);
    assert.match(
      found[0]?.message ?? "",
      /@behivetech\/other is not a dependency/,
    );
  });

  it("fails a relative import that leaves the file's package", () => {
    const found = lint(
      `import { sheet } from "../../../molecules/sheet/sheet.block";`,
      `[{ block: sheet, variant: "print" }]`,
      { inPackage: "src/card", manifest: { name: "x", dependencies: {} } },
    );

    assert.equal(found.length, 1);
    assert.match(found[0]?.message ?? "", /outside this package/);
    assert.deepEqual(
      lint(
        `import { sheet } from "../sheet/sheet.block";`,
        `[{ block: sheet, variant: "print" }]`,
        { inPackage: "src/card", manifest: { name: "x", dependencies: {} } },
      ),
      [],
    );
  });

  it("fails a package import when the package.json is not known", () => {
    const found = lint(
      `import { sheet } from "@behivetech/other/sheet.block";`,
      `[{ block: sheet, variant: "print" }]`,
    );

    assert.equal(found.length, 1);
  });

  it("names the second entry by its place", () => {
    const found = lint(
      `import { sheet } from "../sheet/sheet.block";`,
      `[{ block: sheet, variant: "a" }, { block: 3, variant: "b" }]`,
    );

    assert.equal(found.length, 1);
    assert.match(found[0]?.message ?? "", /inside\[1\] \(variant "b"\)/);
  });
});

describe("a selector key written in an inside entry's web", () => {
  it("is found like one anywhere else in the file", () => {
    const found = checkBlockFolder(
      {
        "card.block.ts": blockWith(
          `import { sheet } from "../sheet/sheet.block";`,
          `[{ block: sheet, variant: "print", web: { "&::after": { content: '""' } } }]`,
        ),
        "card.tsx": component,
      },
      { folder: "src/card" },
    ).filter(({ rule }) => rule === "selector-key");

    assert.equal(found.length, 1);
  });
});
