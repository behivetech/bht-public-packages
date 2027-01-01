import { describe, expect, it } from "vitest";
import { BuildError } from "./build-error.js";
import { compileBlock } from "./rules.js";

const FILE = "demo.block.ts";

const compile = (definition: Record<string, unknown>) =>
  compileBlock("BHT__Demo", definition, FILE);

const message = (definition: Record<string, unknown>): string => {
  let text = "";

  try {
    compile(definition);
  } catch (error) {
    expect(error).toBeInstanceOf(BuildError);
    text = (error as Error).message;
  }

  return text;
};

describe("a failing build names the file and the key", () => {
  it.each([
    [
      "a px length where rem is the rule",
      { width: "16px" },
      "BHT__Demo.width",
      "takes rem",
    ],
    [
      "a px number where rem is the rule",
      { padding: 8 },
      "BHT__Demo.padding",
      "takes rem",
    ],
    [
      "a unit the universal subset does not have",
      { width: "1em" },
      "BHT__Demo.width",
      "not a universal length",
    ],
    [
      "calc()",
      { width: "calc(100% - 1rem)" },
      "BHT__Demo.width",
      "not a universal length",
    ],
    [
      "a unitless line height",
      { lineHeight: 1.5 },
      "BHT__Demo.lineHeight",
      "unitless line height",
    ],
    [
      "a percentage where only sizes take one",
      { borderRadius: "50%" },
      "BHT__Demo.borderRadius",
      "percentage",
    ],
    [
      "currentColor",
      { color: "currentColor" },
      "BHT__Demo.color",
      "not a universal color",
    ],
    [
      "a keyword outside the property's list",
      { display: "block" },
      "BHT__Demo.display",
      "one of flex, inline-flex, none",
    ],
    [
      "a font name where a font token is required",
      { fontFamily: "Inter" },
      "BHT__Demo.fontFamily",
      "font token",
    ],
    [
      "a token that does not exist",
      { backgroundColor: { name: "md-sys-color-nope" } },
      "BHT__Demo.backgroundColor",
      "not a design token",
    ],
    [
      "a web-only property at the top level",
      { cursor: "pointer" },
      "BHT__Demo.cursor",
      "web-only: write it in web",
    ],
    [
      "a property that does not exist",
      { colour: "#000000" },
      "BHT__Demo.colour",
      "not a style property",
    ],
    [
      "a border that is not [width, style, color]",
      { border: "1px solid" },
      "BHT__Demo.border",
      "[width, style, color]",
    ],
    [
      "a one-to-four box with five values",
      { padding: ["1rem", "1rem", "1rem", "1rem", "1rem"] },
      "BHT__Demo.padding",
      "one to 4",
    ],
  ])("%s", (_name, definition, path, reason) => {
    const text = message(definition);

    expect(text).toContain(`${FILE}: ${path}: `);
    expect(text).toContain(reason);
  });

  it("names the variant and the child it was found in", () => {
    expect(
      message({
        children: { label: {} },
        variants: { primary: { children: { label: { width: "10px" } } } },
      }),
    ).toContain(`${FILE}: BHT__Demo.variants.primary.children.label.width: `);
  });

  it("refuses a variant that changes a child the block does not declare", () => {
    expect(
      message({
        children: { label: {} },
        variants: { primary: { children: { icon: { opacity: 1 } } } },
      }),
    ).toContain(
      "BHT__Demo.variants.primary.children.icon: is not declared in the top-level children",
    );
  });

  it("refuses a name with two capitals in a row", () => {
    expect(message({ children: { iconURL: {} } })).toContain(
      "BHT__Demo.children.iconURL: is not a valid child name",
    );
  });

  it("refuses a state, an nth and a media entry that is not one of the contract's", () => {
    expect(message({ states: { active: {} } })).toContain(
      "BHT__Demo.states.active: is not one of hover, focus, focusVisible, focusWithin, focusVisibleWithin, pressed, disabled, empty, invalid, delayedOpen",
    );
    expect(message({ nth: { third: {} } })).toContain(
      "BHT__Demo.nth.third: is not a named position",
    );
  });

  it("refuses a media key that is not a breakpoint or reducedMotion, in a child and a variant too", () => {
    expect(message({ media: { xs: { opacity: 1 } } })).toContain(
      "BHT__Demo.media.xs: is not one of maxSm, sm, md, lg, xl, xxl, reducedMotion, print",
    );
    expect(message({ children: { a: { media: { huge: {} } } } })).toContain(
      "BHT__Demo.children.a.media.huge: is not one of",
    );
    expect(message({ variants: { v: { media: { huge: {} } } } })).toContain(
      "BHT__Demo.variants.v.media.huge: is not one of",
    );
  });

  it("lets reducedMotion hold web declarations, and nothing else that is not a style property (#578)", () => {
    const css = compile({
      children: {
        a: {
          opacity: 1,
          media: {
            reducedMotion: { opacity: 0.5, web: { animation: "none" } },
          },
        },
      },
    });

    expect(css.rules).toContainEqual({
      selector: ".BHT__Demo__a",
      declarations: ["opacity: 0.5", "animation: none"],
      media: "(prefers-reduced-motion: reduce)",
    });
    expect(
      message({
        media: { reducedMotion: { web: { "@keyframes k": { to: {} } } } },
      }),
    ).toContain(
      "BHT__Demo.media.reducedMotion.web.@keyframes k: is an at-rule, which is not valid here",
    );
    expect(
      message({ media: { reducedMotion: { children: { a: {} } } } }),
    ).toContain(
      'BHT__Demo.media.reducedMotion.children: an entry cannot have "children"',
    );
    expect(message({ media: { sm: { web: { animation: "none" } } } })).toBe("");
  });

  it("holds a media entry to universal properties, pointing a web-only one at web", () => {
    expect(message({ media: { md: { cursor: "pointer" } } })).toContain(
      'BHT__Demo.media.md.cursor: "cursor" is web-only: write it in web',
    );
    expect(message({ media: { md: { variants: {} } } })).toContain(
      "BHT__Demo.media.md.variants: an entry cannot have",
    );
    expect(message({ media: { md: { width: "16px" } } })).toContain(
      "BHT__Demo.media.md.width",
    );
  });

  it.each([
    [
      "states",
      { states: { toString: { opacity: 1 } } },
      "BHT__Demo.states.toString",
    ],
    [
      "nth",
      { nth: { constructor: { opacity: 1 } } },
      "BHT__Demo.nth.constructor",
    ],
  ])(
    "does not take an inherited name such as toString for a key of %s",
    (_group, definition, path) => {
      expect(message(definition)).toMatch(
        new RegExp(`${path}: is not (one of|a named position)`),
      );
    },
  );

  it.each([
    [
      "a translate in rem",
      { transform: [{ translateX: "1rem" }] },
      "takes a finite number",
    ],
    [
      "a numeric rotate",
      { transform: [{ rotate: 45 }] },
      'rotate takes "<n>deg"',
    ],
    ["a null step", { transform: [null] }, "exactly one of"],
    [
      "a step with two keys",
      { transform: [{ translateX: 1, translateY: 2 }] },
      "exactly one of",
    ],
    ["an unknown function", { transform: [{ skew: 1 }] }, "exactly one of"],
    [
      "a NaN scale",
      { transform: [{ scale: Number.NaN }] },
      "takes a finite number",
    ],
    ["a NaN length", { borderWidth: Number.NaN }, "not a finite number"],
    [
      "an infinite radius",
      { borderRadius: Number.POSITIVE_INFINITY },
      "not a finite number",
    ],
    ["a negative padding", { padding: "-1rem" }, "negative"],
    ["a negative numeric padding", { paddingTop: -1 }, "negative"],
  ])("refuses %s", (_name, definition, reason) => {
    const text = message(definition);

    expect(text).toContain(`${FILE}: BHT__Demo.`);
    expect(text).toContain(reason);
  });

  it.each([
    [
      "a NaN letter spacing",
      { letterSpacing: Number.NaN },
      "not a letter spacing",
    ],
    ["an empty transform", { transform: [] }, "transform is empty"],
    [
      "a token named constructor",
      { color: { name: "constructor" } },
      "not a design token",
    ],
    [
      "a token named toString",
      { color: { name: "toString" } },
      "not a design token",
    ],
    ["a NaN in web", { web: { width: Number.NaN } }, "not a finite number"],
    [
      "an infinite number in web",
      { web: { height: Number.POSITIVE_INFINITY } },
      "not a finite number",
    ],
  ])("refuses %s", (_name, definition, reason) => {
    const text = message(definition);

    expect(text).toContain(`${FILE}: BHT__Demo.`);
    expect(text).toContain(reason);
  });

  it("names the key of a bad transform step", () => {
    expect(message({ transform: [{ rotate: 45 }] })).toContain(
      `${FILE}: BHT__Demo.transform: `,
    );
  });

  it.each([
    [
      "a color that closes the declaration and opens a rule",
      { color: "rgb(0 0 0); } @import url(x); .x { color: rgb(0 0 0)" },
    ],
    ["a color with a line break", { color: "rgb(0 0 0)\n" }],
    ["a keyword with a brace", { display: "flex}" }],
    ["a border color with a semicolon", { border: [1, "solid", "#fff;"] }],
    [
      "a transform rotate with a semicolon",
      { transform: [{ rotate: "1deg; x" }] },
    ],
  ])("refuses %s", (_name, definition) => {
    const text = message(definition);

    expect(text).toContain(`${FILE}: BHT__Demo.`);
    expect(text.length).toBeGreaterThan(FILE.length);
  });

  it("refuses a keyframes name or a hook that could end a rule", () => {
    expect(
      message({ web: { "@keyframes a{}x": { to: { opacity: 1 } } } }),
    ).toContain("is not a valid keyframes name");
    expect(
      message({ web: { "@keyframes ok": { "to;": { opacity: 1 } } } }),
    ).toContain("is not from, to or a percentage");
    expect(
      message({
        color: { name: "x;}y", fallback: { name: "md-sys-color-primary" } },
      }),
    ).toContain("is not a valid custom property name");
  });

  it("refuses a web key that is not a property name", () => {
    expect(message({ web: { "cursor: x; } .y { a": "b" } })).toContain(
      "is not a property name",
    );
  });

  it("refuses a selector inside a state, and a variant inside a variant", () => {
    expect(message({ nth: { first: { web: {} } } })).toContain(
      "BHT__Demo.nth.first.web: an entry cannot have",
    );
    expect(message({ variants: { a: { variants: {} } } })).toContain(
      "BHT__Demo.variants.a.variants: a variant cannot have",
    );
  });

  it("allows @keyframes in the root's web only", () => {
    expect(
      message({
        variants: { a: { web: { "@keyframes x": { to: { opacity: 1 } } } } },
      }),
    ).toContain("@keyframes and @page are valid in the root's web only");
  });

  it("accepts web-only properties, px and raw CSS inside web", () => {
    expect(() =>
      compile({
        web: {
          cursor: "pointer",
          minHeight: "48px",
          width: "calc(100% - 1rem)",
        },
      }),
    ).not.toThrow();
  });
});
