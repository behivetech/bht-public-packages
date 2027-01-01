import { afterAll, describe, expect, it } from "vitest";
import { matchSelector } from "./selector.js";
import { makeRun } from "./convert-forms-support.js";
import { removeFolder, scratchFolder } from "./test-support.js";

/* What the converter still leaves in the stylesheet, with the reason it gives, and how it reads the selectors (#1053). */

const folder = scratchFolder();
const run = makeRun(folder);

afterAll(() => removeFolder(folder));

describe("what these selectors still cannot be", () => {
  it("leaves a declaration with a fallback (a property written twice) on a restyled child", async () => {
    const found = await run(
      "forms-fallback",
      "  &__x {\n    display: block;\n  }\n\n  &:hover .F__x {\n    height: 100vh;\n    height: 100dvh;\n  }\n",
    );

    expect(found.result.left).toBe(1);
    expect(found.left[0]?.message).toContain("written twice");
  });

  it("leaves a pseudo-element the block has no key for on a restyled child", async () => {
    const found = await run(
      "forms-marker",
      "  &__x {\n    display: block;\n  }\n\n  &:hover .F__x::marker {\n    color: red;\n  }\n",
    );

    expect(found.result.left).toBe(1);
  });

  it("never writes a selector key for any of them", async () => {
    const found = await run(
      "forms-keys",
      "  &__x {\n    display: block;\n  }\n\n  &:hover .F__x a {\n    color: red;\n  }\n\n  &:last-child ~ .F__x {\n    color: red;\n  }\n",
    );

    expect(found.result.left).toBe(2);
    expect(found.result.blockText).not.toContain('"&');
  });
});

describe("reading the selectors", () => {
  const read = (selector: string) => matchSelector(selector, "F");

  it("reads a state's child with its pseudo-element, on a child as well as on the root", () => {
    expect(read(".F:hover .F__x::after")).toMatchObject({
      target: { scope: "root" },
      placement: {
        kind: "nested",
        state: "hover",
        child: "x",
        pseudo: "after",
      },
    });
    expect(read(".F__more[open] .F__show-less")).toMatchObject({
      target: { scope: "child", child: "more" },
      placement: { kind: "nested", state: "open", child: "showLess" },
    });
    expect(read(".F--on .F__a:hover .F__b")).toMatchObject({
      target: { scope: "variantChild", variant: "on", child: "a" },
      placement: { kind: "nested", state: "hover", child: "b" },
    });
  });

  it("reads a position's child, named or a formula, with its pseudo-element", () => {
    expect(read(".F__row:last-child .F__cell")).toMatchObject({
      target: { scope: "child", child: "row" },
      placement: { kind: "nthNested", nth: "last", child: "cell" },
    });
    expect(read(".F:nth-child(3n + 2) .F__cell::before")).toMatchObject({
      placement: {
        kind: "nthNested",
        nth: "3n+2",
        child: "cell",
        pseudo: "before",
      },
    });
    expect(read(".F:last-child:not(:only-child) .F__cell")).toMatchObject({
      placement: { kind: "nthNested", nth: "lastOfMany", child: "cell" },
    });
  });

  it("gives a rule that reaches an element, a sibling or another component no place", () => {
    expect(read(".F:hover .F__x a")).toHaveProperty("problem");
    expect(read(".F:last-child .F__x:hover")).toHaveProperty("problem");
    expect(read(".F:last-child ~ .F__x")).toHaveProperty("problem");
    expect(read(".F:hover .F__x::marker")).toHaveProperty("problem");
  });
});
