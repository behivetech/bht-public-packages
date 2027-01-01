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

describe("a position that restyles a child of the block", () => {
  it.each([
    ["last", ":last-child", "last: { children: { cell:"],
    ["first", ":first-child", "first: { children: { cell:"],
    ["odd", ":nth-child(odd)", "odd: { children: { cell:"],
    ["even", ":nth-child(even)", "even: { children: { cell:"],
    ["notFirst", ":not(:first-child)", "notFirst: { children: { cell:"],
    ["notLast", ":not(:last-child)", "notLast: { children: { cell:"],
    [
      "lastOfMany",
      ":last-child:not(:only-child)",
      "lastOfMany: { children: { cell:",
    ],
    ["a formula", ":nth-child(3n + 2)", '"3n+2": { children: { cell:'],
  ])("writes %s as nth.<position>.children", async (title, selector, form) => {
    const name = `nth-${title.replace(/\W+/g, "-")}`;
    const found = await run(
      name,
      `  &__row {
    display: flex;

    &${selector} .F__cell {
      border-bottom-width: 0;
    }
  }

  &__cell {
    padding: 1rem;
  }
`,
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toContain(form);
    expect(found.result.blockText).not.toContain('"&');
    expect(found.selectorKeys).toEqual([]);
    expect(found.differs()).toEqual([]);
  });

  it("writes the root's position, and a modifier's, on the node it names", async () => {
    const found = await run(
      "nth-root",
      `  &__cell {
    padding: 1rem;
  }

  &:last-child .F__cell {
    margin: 0;
  }

  &--on {
    &.F:first-child .F__cell {
      margin: 1rem;
    }
  }
`,
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /nth: \{\s*last: \{\s*children: \{\s*cell: \{ margin: 0 \}/,
    );
    expect(found.result.blockText).toMatch(
      /on: \{[^]*nth: \{\s*first: \{\s*children: \{\s*cell:/,
    );
    expect(found.selectorKeys).toEqual([]);
    expect(found.differs()).toEqual([]);
  });

  it("writes the web-only declarations of the child a position restyles in that child's web", async () => {
    const found = await run(
      "nth-web",
      `  &__row {
    display: flex;

    &:last-child .F__cell {
      cursor: default;
      border-bottom-width: 0;
    }
  }

  &__cell {
    padding: 1rem;
  }
`,
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /cell: \{\s*borderBottomWidth: 0,\s*web: \{ cursor: "default" \}/,
    );
    expect(found.differs()).toEqual([]);
  });

  it("writes the pseudo-element of the child a position restyles", async () => {
    const found = await run(
      "nth-pseudo",
      `  &__row {
    display: flex;

    &:first-child .F__cell::before {
      content: "";
      opacity: 0.5;
    }
  }

  &__cell {
    padding: 1rem;
  }
`,
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /first: \{\s*children: \{\s*cell: \{\s*pseudo: \{\s*before:/,
    );
    expect(found.differs()).toEqual([]);
  });

  it("writes a position's own style beside the children it restyles", async () => {
    const found = await run(
      "nth-both",
      `  &__row {
    display: flex;

    &:last-child {
      margin: 0;
    }

    &:last-child .F__cell {
      border-bottom-width: 0;
    }
  }

  &__cell {
    padding: 1rem;
  }
`,
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /last: \{\s*margin: 0,\s*children: \{\s*cell:/,
    );
    expect(found.differs()).toEqual([]);
  });

  it("writes a position's child named from the root on the node the position is of, and reports the class it loses", async () => {
    const found = await run(
      "nth-moved",
      `  &__row {
    display: flex;
  }

  &__cell {
    padding: 1rem;
  }

  & &__row:last-child .F__cell {
    margin: 0;
  }
`,
    );

    expect(found.result.left).toBe(0);
    expect(found.result.blockText).toMatch(
      /row: \{[^}]*nth: \{\s*last: \{\s*children: \{\s*cell: \{ margin: 0 \}/,
    );
    expect(
      found.result.notes.some((note) =>
        note.message.includes("loses one class of specificity"),
      ),
    ).toBe(true);
    expect(found.selectorKeys).toEqual([]);
  });

  it("leaves a state and a position of one element that the block would write the other way round", async () => {
    const found = await run(
      "nth-order",
      "  &__cell {\n    color: red;\n  }\n\n  &:hover .F__cell {\n    color: blue;\n  }\n\n  &:last-child .F__cell {\n    color: green;\n  }\n",
    );

    expect(found.left).toHaveLength(1);
    expect(found.left[0]?.line).toBe(
      lineOf(found.scss, "&:last-child .F__cell"),
    );
    expect(found.css).not.toContain("green");
    expect(found.differs([".F:last-child .F__cell"])).toEqual([]);
  });

  it("keeps a position before a state when the stylesheet wrote it that way", async () => {
    const found = await run(
      "nth-order-ok",
      "  &__cell {\n    color: red;\n  }\n\n  &:last-child .F__cell {\n    color: green;\n  }\n\n  &:hover .F__cell {\n    color: blue;\n  }\n",
    );

    expect(found.result.left).toBe(0);
    expect(found.differs()).toEqual([]);
  });

  it("leaves a position's child that follows another of its own element with `!important` on only one", async () => {
    const found = await run(
      "nth-important",
      "  &__cell {\n    padding: 1rem;\n  }\n\n  &:last-child .F__cell {\n    color: green !important;\n  }\n\n  &:hover .F__cell {\n    color: blue;\n  }\n",
    );

    expect(found.left).toHaveLength(1);
    expect(found.left[0]?.line).toBe(lineOf(found.scss, "&:hover .F__cell"));
    expect(found.left[0]?.message).toContain("!important");
    expect(found.css).toContain("green");
    expect(found.css).not.toContain("blue");
  });

  it("leaves a logical size against its physical twin on a restyled child, as everywhere", async () => {
    const found = await run(
      "nth-logical",
      "  &__cell {\n    padding: 1rem;\n  }\n\n  &:hover .F__cell {\n    width: 2rem;\n  }\n\n  &:last-child .F__cell {\n    inline-size: 4rem;\n  }\n",
    );

    expect(found.left).toHaveLength(1);
    expect(found.left[0]?.line).toBe(
      lineOf(found.scss, "&:last-child .F__cell"),
    );
    expect(found.css).not.toContain("4rem");
  });
});
