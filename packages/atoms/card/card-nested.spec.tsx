// A card inside a drawer, a dialog or another card keeps its own corners, background, border and padding. Read from
// the built stylesheet like card-header-padding.spec.tsx: no rule of a padding or scroll variant may reach a
// descendant body or header, because that reaches the body of a card nested in this one.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";

describe("a card nested in another card's body", () => {
  const stylesheet = readFileSync(
    join(import.meta.dirname, "card.block.css"),
    "utf8",
  );
  /** The declarations of the rule written for exactly `selector`. */
  const ruleOf = (selector: string) =>
    new RegExp(
      `(?:^|\\n)\\s*${selector.replaceAll(".", "\\.")} \\{([^}]*)\\}`,
    ).exec(stylesheet)?.[1] ?? "";
  /** The last value of one declaration of a rule, on one line. */
  const valueOf = (selector: string, property: string) =>
    [
      ...ruleOf(selector).matchAll(
        new RegExp(`(?:^|\\s)${property}:\\s*([^;]+);`, "g"),
      ),
    ]
      .at(-1)?.[1]
      ?.replace(/\s+/g, " ")
      .replace(/\( /g, "(")
      .replace(/ \)/g, ")")
      .trim();
  const selectors = [
    ...stylesheet.matchAll(/(?:^|\n)\s*([^{}@/]+?)\s*\{/g),
  ].map((match) => match[1]);
  const PRIVATE = [
    "--card-own-padding",
    "--card-own-body-flex",
    "--card-own-body-min-height",
    "--card-own-body-overflow-y",
  ];

  it("has no padding or scroll rule that reaches a descendant body or header", () => {
    const reaching = selectors.filter((selector) =>
      /--(?:padding|scrollable-body)[a-z-]*(?:\.BHT__Card)?\s+\.BHT__Card__(?:body-padding|header)/.test(
        selector,
      ),
    );

    expect(reaching).toEqual([]);
  });

  it("starts the four public hooks over in the body, so a card in it keeps its own", () => {
    for (const hook of [
      "--card-header-padding-inline",
      "--card-background",
      "--card-radius",
      "--card-border",
    ]) {
      expect(valueOf(".BHT__Card__body-padding", hook)).toBe("initial");
    }
  });

  it("starts every private property over in the root, so a nested card never reads its parent's", () => {
    for (const property of PRIVATE) {
      expect(valueOf(".BHT__Card", property)).toBe("initial");
    }
  });

  it.each([
    ["sm", "var(--spacing-3, 0.75rem)"],
    ["md", "var(--spacing-5, 1.25rem)"],
    ["lg", "var(--spacing-8, 2rem)"],
  ])("sets the padding %s on the root itself", (padding, expected) => {
    expect(
      valueOf(`.BHT__Card--padding-${padding}.BHT__Card`, "--card-own-padding"),
    ).toBe(expected);
  });

  it("sets the scroll on the root of a scrollable card, and the body reads it with the plain defaults", () => {
    const root = ".BHT__Card--scrollable-body.BHT__Card";

    expect(valueOf(root, "--card-own-body-flex")).toBe("1");
    expect(valueOf(root, "--card-own-body-min-height")).toBe("0");
    expect(valueOf(root, "--card-own-body-overflow-y")).toBe("auto");
    expect(valueOf(".BHT__Card__body-padding", "flex")).toBe(
      "var(--card-own-body-flex, 0 1 auto)",
    );
    expect(valueOf(".BHT__Card__body-padding", "min-height")).toBe(
      "var(--card-own-body-min-height, auto)",
    );
    expect(valueOf(".BHT__Card__body-padding", "overflow-y")).toBe(
      "var(--card-own-body-overflow-y, visible)",
    );
  });

  it("keeps a scrollable tile's min-height at 0 and any other tile's at 2.75rem", () => {
    expect(
      valueOf(".BHT__Card--interactive .BHT__Card__body-padding", "min-height"),
    ).toBe("var(--card-own-body-min-height, 2.75rem)");
  });
});
