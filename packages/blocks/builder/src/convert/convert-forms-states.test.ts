import { afterAll, describe, expect, it } from "vitest";
import { lineOf, makeRun } from "./convert-forms-support.js";
import { removeFolder, scratchFolder } from "./test-support.js";

/*
 * A state's or a position's child that the block restyles (contract 984, sections 3 and 5; #1053). Each form is
 * proved three ways: no rule is left in the stylesheet, the block holds the named form (and no selector key), and
 * the CSS built from the block keeps the winner of every property of the stylesheet's.
 */

const folder = scratchFolder();
const run = makeRun(folder);

afterAll(() => removeFolder(folder));

describe("a child's state that restyles a child of the block", () => {
  it("writes &[open] .F__x as the root's open state restyling x", async () => {
    const found = await run(
      "open-root",
      "  &__x {\n    color: red;\n  }\n\n  &[open] .F__x {\n    color: blue;\n  }\n",
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /states: \{\s*open: \{\s*children: \{\s*x: \{/,
    );
    expect(found.result.blockText).not.toContain('"&');
    expect(found.selectorKeys).toEqual([]);
    expect(found.css).toContain(".F[open] .F__x");
    expect(found.differs()).toEqual([]);
  });

  it("writes a child's own [open] state with the children it restyles, the details pattern", async () => {
    const found = await run(
      "open-child",
      `  &__more {
    display: block;

    &[open] .F__show-more {
      display: none;
    }

    &[open] .F__show-less {
      display: inline;
      cursor: pointer;
    }
  }

  &__show-more {
    color: red;
  }

  &__show-less {
    display: none;
  }
`,
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /more: \{\s*states: \{\s*open: \{\s*children: \{\s*showMore:/,
    );
    expect(found.result.blockText).toContain("showLess:");
    expect(found.result.blockText).not.toContain('"&');
    expect(found.selectorKeys).toEqual([]);
    expect(found.css).toContain(".F__more[open] .F__show-less");
    expect(found.differs()).toEqual([]);
  });

  it("writes a child's state under a modifier, on the modifier's own child", async () => {
    const found = await run(
      "open-variant",
      `  &__a {
    color: red;
  }

  &__b {
    color: red;
  }

  &--on {
    .F {
      &__a:hover .F__b {
        color: blue;
      }
    }
  }
`,
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /variants: \{\s*on: \{\s*children: \{\s*a: \{\s*states: \{\s*hover: \{\s*children: \{\s*b:/,
    );
    expect(found.selectorKeys).toEqual([]);
    expect(found.differs()).toEqual([]);
  });

  it("writes the web-only declarations of the restyled child in that child's web", async () => {
    const found = await run(
      "open-web",
      "  &__x {\n    display: block;\n  }\n\n  &:hover .F__x {\n    cursor: pointer;\n    opacity: 0.5;\n  }\n",
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /children: \{\s*x: \{\s*opacity: 0.5,\s*web: \{ cursor: "pointer" \}/,
    );
    expect(found.css).toMatch(/\.F:hover \.F__x \{[^}]*cursor: pointer/);
    expect(found.differs()).toEqual([]);
  });

  it("writes the restyled child's own pseudo-element under it", async () => {
    const found = await run(
      "open-pseudo",
      '  &__x {\n    display: block;\n  }\n\n  &:hover .F__x::after {\n    content: "";\n    opacity: 1;\n  }\n',
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /children: \{\s*x: \{\s*pseudo: \{\s*after:/,
    );
    expect(found.css).toContain(".F:hover .F__x::after");
    expect(found.differs()).toEqual([]);
  });

  it("declares the child it restyles at the top level, which the block needs to build", async () => {
    const found = await run(
      "open-declared",
      "  &:hover .F__fresh {\n    opacity: 0.5;\n  }\n",
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(/children: \{\s*fresh: \{\}/);
    expect(found.differs()).toEqual([]);
  });

  it("leaves two states of one element that the block would write the other way round, saying both lines", async () => {
    const found = await run(
      "open-order",
      "  &__x {\n    color: red;\n  }\n\n  &[open] .F__x {\n    color: blue;\n  }\n\n  &:hover .F__x {\n    color: green;\n  }\n",
    );

    expect(found.left).toHaveLength(1);
    expect(found.left[0]?.line).toBe(lineOf(found.scss, "&:hover .F__x"));
    expect(found.left[0]?.message).toContain(
      `at line ${lineOf(found.scss, "&[open] .F__x")}`,
    );
    expect(found.css).not.toContain("green");
    expect(found.differs([".F:hover .F__x"])).toEqual([]);
  });

  it("leaves a declaration only the web has that follows a web one of its family in the same order", async () => {
    const found = await run(
      "open-family",
      "  &__x {\n    display: block;\n  }\n\n  &:hover .F__x {\n    border: none;\n    border-color: red;\n  }\n",
    );

    expect(found.result.left).toBe(0);
    expect(found.differs()).toEqual([]);
  });
});
