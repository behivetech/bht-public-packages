import { afterAll, describe, expect, it } from "vitest";
import { lineOf, makeRun } from "./convert-forms-support.js";
import { removeFolder, scratchFolder } from "./test-support.js";

/* Named keys under a media or container condition (contract 984, section 5; #1053): each is proved three ways, as in `convert-forms-states.test.ts`. */

const folder = scratchFolder();
const run = makeRun(folder);

afterAll(() => removeFolder(folder));

describe("a pseudo-element, a state or a position under a condition", () => {
  const CASES: ReadonlyArray<
    readonly [string, string, readonly string[], string]
  > = [
    [
      "print: a pseudo-element",
      "  @media print {\n    &::after {\n      content: none;\n      opacity: 0;\n    }\n  }\n",
      ["print: {", "pseudo: { after:"],
      "@media print { .F::after {",
    ],
    [
      "reduced motion: a pseudo-element's web-only declaration",
      "  @media (prefers-reduced-motion: reduce) {\n    &::before {\n      transition: none;\n    }\n  }\n",
      ["reducedMotion: {", 'transition: "none"'],
      "@media (prefers-reduced-motion: reduce) { .F::before {",
    ],
    [
      "a breakpoint: a state",
      "  @media (min-width: 48rem) {\n    &:hover {\n      opacity: 0.8;\n      cursor: pointer;\n    }\n  }\n",
      ["md: {", "hover: { opacity: 0.8", 'cursor: "pointer"'],
      "@media (min-width: 48rem) { .F:hover {",
    ],
    [
      "a breakpoint: a state under a :not()",
      "  @media (min-width: 48rem) {\n    &:hover:not(:disabled) {\n      opacity: 0.8;\n    }\n  }\n",
      ["md: {", 'unless: { states: ["disabled"] }'],
      "@media (min-width: 48rem) { .F:hover:not(:disabled) {",
    ],
    [
      "a breakpoint: a state's pseudo-element",
      "  @media (min-width: 48rem) {\n    &:focus-visible::after {\n      opacity: 1;\n    }\n  }\n",
      ["md: {", "focusVisible:", "pseudo: { after: { opacity: 1 } }"],
      "@media (min-width: 48rem) { .F:focus-visible::after {",
    ],
    [
      "a breakpoint: a position",
      "  @media (min-width: 48rem) {\n    &:nth-child(2n + 1) {\n      opacity: 0.5;\n    }\n    &:not(:first-child) {\n      margin-inline-start: 0;\n    }\n  }\n",
      ['"2n+1": { opacity: 0.5 }', "notFirst:"],
      "@media (min-width: 48rem) { .F:nth-child(2n + 1) {",
    ],
    [
      "a breakpoint: the block's own child",
      "  &__x {\n    color: red;\n  }\n\n  @media (min-width: 64rem) {\n    &__x::before {\n      content: none;\n    }\n    &__x:first-child {\n      margin-top: 0;\n    }\n  }\n",
      ["lg: {", "nth: { first:", "pseudo: { before:"],
      "@media (min-width: 64rem) { .F__x::before {",
    ],
    [
      "a container query: a state and a pseudo-element",
      "  @container card (min-width: 20rem) {\n    &:hover {\n      opacity: 0.8;\n    }\n    &::after {\n      content: none;\n    }\n  }\n",
      [
        '"@container card (min-width: 20rem)": {',
        "states: { hover:",
        "pseudo:",
      ],
      "@container card (min-width: 20rem) { .F:hover {",
    ],
    [
      "an @media (<condition>) block: a state",
      "  @media (hover: hover) {\n    &:focus-visible {\n      outline: 1px solid red;\n    }\n  }\n",
      ['"@media (hover: hover)": {', "focusVisible:"],
      "@media (hover: hover) { .F:focus-visible {",
    ],
  ];

  it.each(CASES)(
    "%s is written as a named key of the condition",
    async (title, body, forms, selector) => {
      const name = `cond-${title.replace(/\W+/g, "-")}`;
      const found = await run(name, body);

      expect(found.left).toEqual([]);
      expect(found.result.left).toBe(0);
      forms.forEach((form) => expect(found.result.blockText).toContain(form));
      expect(found.result.blockText).not.toContain('"&');
      expect(found.selectorKeys).toEqual([]);
      expect(found.css.replace(/\s+/g, " ")).toContain(selector);
      expect(found.differs()).toEqual([]);
    },
  );

  it("keeps a state under a condition apart from the same state outside it, which may carry another :not()", async () => {
    const found = await run(
      "cond-apart",
      "  &:hover {\n    opacity: 0.9;\n  }\n\n  @media (min-width: 48rem) {\n    &:hover:not(:disabled) {\n      opacity: 0.8;\n    }\n  }\n",
    );

    expect(found.result.left).toBe(0);
    expect(found.differs()).toEqual([]);
  });

  it("leaves the second rule of a state under one condition that carries another :not(), as outside a condition", async () => {
    const found = await run(
      "cond-two-unless",
      "  @media print {\n    &:hover {\n      opacity: 0.9;\n    }\n    &:hover:not(:disabled) {\n      opacity: 0.8;\n    }\n  }\n",
    );

    expect(found.result.left).toBe(1);
    expect(found.left[0]?.message).toContain("one `unless`");
  });

  it("reads the same position under two conditions as two entries", async () => {
    const found = await run(
      "cond-twice",
      "  &:first-child {\n    opacity: 0.1;\n  }\n\n  @media print {\n    &:first-child {\n      opacity: 0.2;\n    }\n  }\n",
    );

    expect(found.result.left).toBe(0);
    expect(found.differs()).toEqual([]);
  });

  describe("the order the block writes them in", () => {
    it("leaves a position that would lose to a state it beats today, saying both rules, and the other one still wins", async () => {
      const found = await run(
        "cond-order",
        "  @media (min-width: 48rem) {\n    &:hover {\n      opacity: 0.8;\n    }\n    &:first-child {\n      opacity: 0.9;\n    }\n  }\n",
      );

      expect(found.left).toHaveLength(1);
      // a rule inside a condition is reported at the line of the block that holds it
      expect(found.left[0]?.line).toBe(lineOf(found.scss, "@media"));
      expect(found.left[0]?.message).toContain(
        ".F:first-child in @media (min-width: 48rem) (it wins over .F:hover in @media (min-width: 48rem)",
      );
      expect(found.css).toContain("0.8");
      expect(found.css).not.toContain("0.9");
      expect(
        found.differs(["@media (min-width: 48rem) .F:first-child"]),
      ).toEqual([]);
    });

    it("keeps the order when the position comes first, as the block writes it", async () => {
      const found = await run(
        "cond-order-ok",
        "  @media (min-width: 48rem) {\n    &:first-child {\n      opacity: 0.9;\n    }\n    &:hover {\n      opacity: 0.8;\n    }\n  }\n",
      );

      expect(found.result.left).toBe(0);
      expect(found.differs()).toEqual([]);
    });

    it("leaves the position that was met a second time, which the block would write before the one it beats", async () => {
      const found = await run(
        "cond-nth-twice",
        "  &:first-child {\n    opacity: 0.1;\n  }\n  &:last-child {\n    opacity: 0.2;\n  }\n  &:first-child {\n    opacity: 0.3;\n  }\n",
      );

      expect(found.result.left).toBe(1);
      expect(found.left[0]?.line).toBe(
        found.scss.split("\n").lastIndexOf("  &:first-child {") + 1,
      );
      expect(found.css).not.toContain("0.3");
    });

    it("writes a condition's rules after the node's own, so a state under media beats the node's state of the same weight", async () => {
      const found = await run(
        "cond-after",
        "  &:hover {\n    opacity: 0.9;\n  }\n\n  @media print {\n    &:hover {\n      opacity: 0.5;\n    }\n  }\n",
      );

      expect(found.result.left).toBe(0);
      expect(found.differs()).toEqual([]);
    });

    it("leaves a rule under a width that follows a reduced-motion rule it beats today", async () => {
      const found = await run(
        "cond-width-after-motion",
        "  @media (prefers-reduced-motion: reduce) {\n    &:hover {\n      opacity: 0.5;\n    }\n  }\n\n  @media (min-width: 48rem) {\n    &:hover {\n      opacity: 0.8;\n    }\n  }\n",
      );

      expect(found.left).toHaveLength(1);
      expect(found.left[0]?.message).toContain("@media (min-width: 48rem)");
      expect(found.differs(["@media (min-width: 48rem) .F:hover"])).toEqual([]);
    });

    it("leaves an `!important` state under a condition that another rule of its element beats only by order", async () => {
      const found = await run(
        "cond-important",
        "  @media print {\n    &:hover {\n      opacity: 0.5 !important;\n    }\n    &:first-child {\n      opacity: 0.9;\n    }\n  }\n",
      );

      expect(found.left.length).toBeGreaterThan(0);
      expect(found.left.map((note) => note.message).join("\n")).toContain(
        "!important",
      );
    });
  });

  describe("what a condition's entry cannot hold", () => {
    it("leaves a declaration only the web has on a position, which an nth entry has no web for, and says so", async () => {
      const found = await run(
        "cond-nth-web",
        "  @media print {\n    &:first-child {\n      cursor: pointer;\n    }\n  }\n",
      );

      expect(found.result.left).toBe(1);
      expect(found.left[0]?.message).toContain(
        "an `nth` entry holds style properties only",
      );
      expect(found.left[0]?.message).not.toContain("does not write");
    });

    it("leaves a state's or a position's child under a condition, which a media entry's state and nth do not nest", async () => {
      const found = await run(
        "cond-child",
        "  &__x {\n    color: red;\n  }\n\n  @media print {\n    &:hover .F__x {\n      color: blue;\n    }\n    &:last-child .F__x {\n      color: green;\n    }\n  }\n",
      );

      expect(found.result.left).toBe(2);
      found.left.forEach((note) =>
        expect(note.message).toContain("nest no children"),
      );
      expect(found.css).not.toContain("blue");
      expect(found.css).not.toContain("green");
    });
  });
});
