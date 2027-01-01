// The header's padding as the built stylesheet writes it. Kept out of card.spec.tsx because the builder's
// conversion test runs that spec against a Card converted from the stylesheet it had before the pilot.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Card } from "./card.js";

describe("the header's left and right padding", () => {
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
  const valueOf = (selector: string, property: string) => {
    const matches = [
      ...ruleOf(selector).matchAll(
        new RegExp(`(?:^|\\s)${property}:\\s*([^;]+);`, "g"),
      ),
    ];

    return matches
      .at(-1)?.[1]
      ?.replace(/\s+/g, " ")
      .replace(/\( /g, "(")
      .replace(/ \)/g, ")")
      .trim();
  };

  it.each([
    ["sm", "var(--spacing-3, 0.75rem)"],
    ["md", "var(--spacing-5, 1.25rem)"],
    ["lg", "var(--spacing-8, 2rem)"],
  ])(
    "is the body's padding with padding %s, so the title lines up with the content",
    (padding, expected) => {
      // the card's own root holds the padding, and its own body and header both read it
      expect(
        valueOf(
          `.BHT__Card--padding-${padding}.BHT__Card`,
          "--card-own-padding",
        ),
      ).toBe(expected);
      expect(valueOf(".BHT__Card__body-padding", "padding")).toBe(
        "var(--card-own-padding, 0)",
      );
      expect(valueOf(".BHT__Card__header", "padding-inline")).toMatch(
        /^var\(--card-own-padding, /,
      );
      // only the left and right padding follow the body: the top and bottom stay the header's own
      expect(ruleOf(".BHT__Card__header")).not.toMatch(/(?:^|\s)padding:/);
      expect(valueOf(".BHT__Card__header", "padding-block")).toBe(
        "var(--spacing-4, 1rem)",
      );
    },
  );

  it("stays the header's own with no padding, and a parent can set it through --card-header-padding-inline", () => {
    expect(valueOf(".BHT__Card__header", "padding-inline")).toBe(
      "var(--card-own-padding, var(--card-header-padding-inline, var(--spacing-6, 1.5rem)))",
    );
    expect(ruleOf(".BHT__Card--padding-none .BHT__Card__header")).toBe("");
    expect(ruleOf(".BHT__Card--padding-none.BHT__Card")).toBe("");
    // a card inside another's body starts over: the parent's value is for the parent's own header
    expect(
      valueOf(".BHT__Card__body-padding", "--card-header-padding-inline"),
    ).toBe("initial");
  });

  it("puts the padding class on the root, where the root's own padding property is set", () => {
    const { container } = render(
      <Card title="Settings" padding="lg">
        Content
      </Card>,
    );
    const root = container.firstChild as HTMLElement;

    expect(root).toHaveClass("BHT__Card--padding-lg");
    expect(root.querySelector(".BHT__Card__header")).not.toBeNull();
    expect(root.querySelector(".BHT__Card__body-padding")).not.toBeNull();
  });
});
