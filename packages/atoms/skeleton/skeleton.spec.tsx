import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { Skeleton } from "./skeleton.js";

describe("Skeleton", () => {
  it("is hidden from assistive technology", () => {
    const { container } = render(<Skeleton />);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("carries the BHT__Skeleton--text class by default, and only the chosen shape's class (#578)", () => {
    const { container, rerender } = render(<Skeleton />);
    const root = () => container.firstElementChild as HTMLElement;

    expect(root().className).toBe("BHT__Skeleton--text BHT__Skeleton");
    rerender(<Skeleton variant="rect" />);
    expect(root().className).toBe("BHT__Skeleton--rect BHT__Skeleton");
  });

  it("draws one text line by default", () => {
    const { container } = render(<Skeleton />);
    expect(container.querySelectorAll('[class*="line"]')).toHaveLength(1);
  });

  it("draws as many text lines as asked", () => {
    const { container } = render(<Skeleton lines={3} />);
    expect(container.querySelectorAll('[class*="line"]')).toHaveLength(3);
  });

  it("draws no lines for a block", () => {
    const { container } = render(<Skeleton variant="rect" lines={3} />);
    expect(container.querySelectorAll('[class*="line"]')).toHaveLength(0);
  });

  it("applies the variant modifier and the additional className", () => {
    const { container } = render(
      <Skeleton variant="circle" className="custom" />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("circle");
    expect(root.className).toContain("custom");
  });

  describe("sizing through custom properties", () => {
    const stylesheet = readFileSync(
      join(import.meta.dirname, "skeleton.block.css"),
      "utf8",
    );
    /** The declarations of the rule written for exactly `selector`. */
    const ruleOf = (selector: string) =>
      new RegExp(
        `(?:^|\\n)\\s*${selector.replaceAll(".", "\\.")} \\{([^}]*)\\}`,
      ).exec(stylesheet)?.[1] ?? "";

    it("reads the width from --skeleton-width for text, heading and circle", () => {
      expect(ruleOf(".BHT__Skeleton")).toContain(
        "width: var(--skeleton-width, 100%)",
      );
      expect(ruleOf(".BHT__Skeleton--heading.BHT__Skeleton")).toContain(
        "width: var(--skeleton-width",
      );
      expect(ruleOf(".BHT__Skeleton--circle.BHT__Skeleton")).toContain(
        "width: var(--skeleton-width",
      );
    });

    it("reads the height from --skeleton-height for heading, rect and circle", () => {
      ["heading", "rect", "circle"].forEach((variant) => {
        expect(ruleOf(`.BHT__Skeleton--${variant}.BHT__Skeleton`)).toContain(
          "height: var(--skeleton-height",
        );
      });
    });

    it("stops the pulse under prefers-reduced-motion, on the lines and on every shape (#578)", () => {
      const reduced = stylesheet.slice(
        stylesheet.indexOf("@media (prefers-reduced-motion: reduce)"),
      );

      [
        ".BHT__Skeleton__line",
        ".BHT__Skeleton--heading.BHT__Skeleton",
        ".BHT__Skeleton--rect.BHT__Skeleton",
        ".BHT__Skeleton--circle.BHT__Skeleton",
      ].forEach((selector) => {
        expect(reduced).toMatch(
          new RegExp(
            `@media \\(prefers-reduced-motion: reduce\\) \\{\\s*${selector.replaceAll(".", "\\.")} \\{\\s*animation: none;`,
          ),
        );
      });
    });
  });
});
