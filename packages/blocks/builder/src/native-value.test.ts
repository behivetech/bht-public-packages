import { describe, expect, it } from "vitest";
import { createToken, tokens } from "@behivetech/blocks.core/tokens";
import { hook } from "@behivetech/blocks.core";
import { BuildError } from "./build-error.js";
import { convertEntry, type NativeContext, type Pair } from "./native-value.js";
import { type ColorScheme } from "./constants.js";

const WHERE = { file: "x.block.ts", path: "BHT__X" };
const { color, spacing, type, shape, elevation } = tokens;

const convert = (
  pairs: readonly Pair[],
  options: Partial<NativeContext> & { hatch?: readonly Pair[] } = {},
) => {
  const { hatch = [], ...context } = options;
  const { style, colors, names } = convertEntry(
    pairs,
    hatch,
    { scheme: "light", row: true, ...context },
    WHERE,
  );

  return {
    style: Object.fromEntries(style),
    order: [...style.keys()],
    colors,
    names: Object.fromEntries(names),
  };
};

const styleOf = (...pairs: Pair[]) => convert(pairs).style;

/** The four sides of a shorthand as the keys the builder writes: `four("padding", 4, 8, 4, 8)`. */
const four = (
  base: string,
  top: unknown,
  right: unknown,
  bottom: unknown,
  left: unknown,
  suffix = "",
) => ({
  [`${base}Top${suffix}`]: top,
  [`${base}Right${suffix}`]: right,
  [`${base}Bottom${suffix}`]: bottom,
  [`${base}Left${suffix}`]: left,
});

describe("lengths, on native (contract 4.1 and 4.3)", () => {
  it("writes px as dp, rem as 16 dp, and keeps a percentage and auto", () => {
    expect(
      styleOf(
        ["borderRadius", "8px"],
        ["gap", "0.5rem"],
        ["width", "50%"],
        ["marginTop", "auto"],
        ["minHeight", "2.5rem"],
      ),
    ).toEqual({
      borderTopLeftRadius: 8,
      borderTopRightRadius: 8,
      borderBottomRightRadius: 8,
      borderBottomLeftRadius: 8,
      rowGap: 8,
      columnGap: 8,
      width: "50%",
      marginTop: "auto",
      minHeight: 40,
    });
  });

  it("reads a spacing, shape or type token as its value in dp", () => {
    expect(
      styleOf(
        ["padding", spacing[4]],
        ["borderRadius", shape.cornerFull],
        ["fontSize", type.labelLarge.size],
        ["lineHeight", type.labelLarge.lineHeight],
      ),
    ).toEqual({
      ...four("padding", 16, 16, 16, 16),
      borderTopLeftRadius: 9999,
      borderTopRightRadius: 9999,
      borderBottomRightRadius: 9999,
      borderBottomLeftRadius: 9999,
      fontSize: 14,
      lineHeight: 20,
    });
  });
});

describe("shorthands, on native", () => {
  it("writes padding as its four sides whatever the number of values", () => {
    expect(styleOf(["padding", "0.5rem"])).toEqual(four("padding", 8, 8, 8, 8));
    expect(styleOf(["padding", ["0.5rem", "1rem"]])).toEqual(
      four("padding", 8, 16, 8, 16),
    );
    expect(styleOf(["padding", ["0.25rem", "0.5rem", "0.75rem"]])).toEqual(
      four("padding", 4, 8, 12, 8),
    );
    expect(
      styleOf(["padding", ["0.25rem", "0.5rem", "0.75rem", "1rem"]]),
    ).toEqual(four("padding", 4, 8, 12, 16));
  });

  it("writes margin the same way, and the logical forms as the sides they are", () => {
    expect(styleOf(["margin", ["0.25rem", "0.5rem"]])).toEqual(
      four("margin", 4, 8, 4, 8),
    );
    expect(
      styleOf(
        ["paddingInline", "1rem"],
        ["paddingBlock", "0.5rem"],
        ["paddingInlineStart", "0.5rem"],
        ["paddingInlineEnd", "0.25rem"],
        ["marginBlockStart", "1rem"],
        ["marginBlockEnd", "0.5rem"],
        ["marginInlineStart", "0.5rem"],
      ),
    ).toEqual({
      paddingLeft: 16,
      paddingRight: 16,
      paddingTop: 8,
      paddingBottom: 8,
      paddingStart: 8,
      paddingEnd: 4,
      marginTop: 16,
      marginBottom: 8,
      marginStart: 8,
    });
  });

  it("writes gap as rowGap and columnGap", () => {
    expect(styleOf(["gap", ["0.5rem", "1rem"]])).toEqual({
      rowGap: 8,
      columnGap: 16,
    });
    expect(styleOf(["gap", "0.5rem"])).toEqual({ rowGap: 8, columnGap: 8 });
  });

  it("expands inset to the four sides", () => {
    expect(styleOf(["inset", 0])).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
    expect(styleOf(["inset", ["0.5rem", "1rem"]])).toEqual({
      top: 8,
      right: 16,
      bottom: 8,
      left: 16,
    });
  });

  it("writes border as the four sides' width and color and the one style, and a side as that side's", () => {
    const whole = convert([["border", [1, "solid", color.outlineVariant]]]);
    const side = convert([["borderBottom", [2, "dashed", "#ff0000"]]]);

    expect(whole.style).toEqual({
      ...four("border", 1, 1, 1, 1, "Width"),
      borderStyle: "solid",
      ...four("border", "#c6c6c6", "#c6c6c6", "#c6c6c6", "#c6c6c6", "Color"),
    });
    expect([...whole.colors]).toHaveLength(4);
    expect(side.style).toEqual({
      borderBottomWidth: 2,
      borderBottomColor: "#ff0000",
      borderStyle: "dashed",
    });
  });

  it("refuses two sides with different border styles in one entry", () => {
    expect(() =>
      convert([
        ["borderTop", [1, "solid", "#000000"]],
        ["borderBottom", [1, "dashed", "#000000"]],
      ]),
    ).toThrow(/different styles/);
    expect(
      styleOf(
        ["borderTop", [1, "solid", "#000000"]],
        ["borderBottom", [1, "solid", "#000000"]],
      ),
    ).toMatchObject({ borderStyle: "solid" });
  });

  it("lets an explicit borderStyle override the one a border tuple wrote", () => {
    expect(
      styleOf(["border", [1, "solid", "#000000"]], ["borderStyle", "dashed"]),
    ).toMatchObject({ borderStyle: "dashed" });
  });

  it("writes borderWidth, borderColor and borderRadius as four sides or four corners", () => {
    expect(styleOf(["borderWidth", 2])).toEqual(
      four("border", 2, 2, 2, 2, "Width"),
    );
    expect(styleOf(["borderWidth", [1, 2]])).toEqual(
      four("border", 1, 2, 1, 2, "Width"),
    );
    expect(styleOf(["borderColor", ["#111111", "#222222", "#333333"]])).toEqual(
      four("border", "#111111", "#222222", "#333333", "#222222", "Color"),
    );
    expect(styleOf(["borderRadius", 4])).toEqual({
      borderTopLeftRadius: 4,
      borderTopRightRadius: 4,
      borderBottomRightRadius: 4,
      borderBottomLeftRadius: 4,
    });
    expect(styleOf(["borderRadius", [4, 8]])).toEqual({
      borderTopLeftRadius: 4,
      borderTopRightRadius: 8,
      borderBottomRightRadius: 4,
      borderBottomLeftRadius: 8,
    });
    expect(styleOf(["borderRadius", [1, 2, 3, 4]])).toEqual({
      borderTopLeftRadius: 1,
      borderTopRightRadius: 2,
      borderBottomRightRadius: 3,
      borderBottomLeftRadius: 4,
    });
  });
});

describe("display and direction, on native", () => {
  it("writes inline-flex as flex and adds the row CSS has by default", () => {
    const { style, order } = convert([
      ["display", "inline-flex"],
      ["gap", "0.5rem"],
    ]);

    expect(style).toEqual({
      display: "flex",
      flexDirection: "row",
      rowGap: 8,
      columnGap: 8,
    });
    expect(order).toEqual(["display", "flexDirection", "rowGap", "columnGap"]);
  });

  it("leaves a direction alone when the node sets one, and adds none to display none", () => {
    expect(convert([["display", "flex"]], { row: false }).style).toEqual({
      display: "flex",
    });
    expect(styleOf(["display", "none"])).toEqual({ display: "none" });
    expect(
      convert(
        [
          ["flexDirection", "column"],
          ["display", "flex"],
        ],
        { row: true },
      ).style,
    ).toEqual({ flexDirection: "column", display: "flex" });
  });
});

describe("text, on native", () => {
  it("multiplies an em letter spacing by the entry's font size and rounds it", () => {
    expect(
      styleOf(
        ["fontSize", type.labelLarge.size],
        ["letterSpacing", type.labelLarge.tracking],
      ),
    ).toEqual({ fontSize: 14, letterSpacing: 0.0994 });
    expect(styleOf(["fontSize", "1rem"], ["letterSpacing", "0.01em"])).toEqual({
      fontSize: 16,
      letterSpacing: 0.16,
    });
  });

  it("falls back to the node's base font size, and refuses when there is none", () => {
    expect(
      convert([["letterSpacing", "0.5em"]], { baseFontSize: 10 }).style,
    ).toEqual({ letterSpacing: 5 });
    expect(() => convert([["letterSpacing", "0.5em"]])).toThrow(BuildError);
    expect(() => convert([["letterSpacing", "0.5em"]])).toThrow(/fontSize/);
  });

  it("writes a px letter spacing as dp, the first font family, and weights as strings", () => {
    expect(
      styleOf(
        ["letterSpacing", "2px"],
        ["fontFamily", type.titleMedium.font],
        ["fontWeight", type.titleMedium.weight],
        ["fontWeight", "600"],
      ),
    ).toEqual({ letterSpacing: 2, fontFamily: "Inter", fontWeight: "600" });
  });

  it("keeps a transform as the same array", () => {
    const transform = [{ translateY: 4 }, { rotate: "45deg" }];

    expect(styleOf(["transform", transform])).toEqual({ transform });
  });

  it("writes a shadow token as its CSS box-shadow string", () => {
    expect(styleOf(["boxShadow", elevation.level2])).toEqual({
      boxShadow:
        "0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)",
    });
  });
});

describe("tokens and schemes, on native", () => {
  const forScheme = (scheme: ColorScheme) =>
    convert(
      [
        ["backgroundColor", color.primary],
        ["borderColor", "#123456"],
        ["padding", spacing[2]],
      ],
      { scheme },
    );

  it("resolves a color token to its value for the scheme, and says which properties read one", () => {
    const light = forScheme("light");
    const dark = forScheme("dark");

    expect(light.style.backgroundColor).toBe("#64558f");
    expect(dark.style.backgroundColor).toBe("#cebdfe");
    expect([...light.colors]).toEqual(["backgroundColor"]);
  });

  it("gives a non-color entry the same value in both schemes and no color", () => {
    const light = convert([["padding", spacing[2]]]);

    expect(light.colors.size).toBe(0);
    expect(
      convert([["padding", spacing[2]]], { scheme: "dark" }).style,
    ).toEqual(light.style);
  });

  it("resolves a hook to its fallback, which is a color when the property is one", () => {
    const labelColor = hook("button-label-color", color.primary);
    const { style, colors } = convert([["color", labelColor]]);

    expect(style.color).toBe("#64558f");
    expect([...colors]).toEqual(["color"]);
  });

  it("records the token of every color property, and nothing for a literal", () => {
    const { names } = convert([
      ["backgroundColor", color.surfaceVariant],
      ["borderColor", [color.outlineVariant, "#123456"]],
      ["color", "#000000"],
      ["padding", spacing[2]],
    ]);

    expect(names).toEqual({
      backgroundColor: "md-sys-color-surface-variant",
      borderTopColor: "md-sys-color-outline-variant",
      borderBottomColor: "md-sys-color-outline-variant",
    });
  });

  it("records a brand accent under its own name and then its fallback's, and any other hook as its fallback", () => {
    const { names } = convert([
      ["backgroundColor", hook("brand-red-vivid", color.primary)],
      ["color", hook("button-label-color", color.onPrimary)],
    ]);

    expect(names).toEqual({
      backgroundColor: ["brand-red-vivid", "md-sys-color-primary"],
      color: "md-sys-color-on-primary",
    });
  });

  it("drops the name when a literal in the native hatch replaces the token's color, and records it again for a token after a literal", () => {
    const over = convert([["color", color.primary]], {
      hatch: [["color", "#ff0000"]],
    });
    const back = convert([["color", color.primary]], {
      hatch: [
        ["color", "#ff0000"],
        ["color", color.onPrimary],
      ],
    });

    expect(over.style.color).toBe("#ff0000");
    expect(over.names).toEqual({});
    expect([...over.colors]).toEqual([]);
    expect(back.names).toEqual({ color: "md-sys-color-on-primary" });
    expect([...back.colors]).toEqual(["color"]);
  });

  it("keeps a name only for the sides whose last write is a token: a longhand literal after a shorthand, and the shorthand after it", () => {
    const after = convert([
      ["borderColor", color.primary],
      ["borderTopColor", "#ff0000"],
    ]);
    const before = convert([
      ["borderTopColor", "#ff0000"],
      ["borderColor", color.primary],
    ]);

    expect(after.style.borderTopColor).toBe("#ff0000");
    expect(after.names).toEqual({
      borderRightColor: "md-sys-color-primary",
      borderBottomColor: "md-sys-color-primary",
      borderLeftColor: "md-sys-color-primary",
    });
    expect(before.names.borderTopColor).toBe("md-sys-color-primary");
  });

  it("drops the names of a border tuple that a literal tuple replaces", () => {
    const { names } = convert([
      ["border", [1, "solid", color.primary]],
      ["border", [1, "solid", "#ff0000"]],
    ]);

    expect(names).toEqual({});
  });

  it("refuses a token that is not in the token source", () => {
    expect(() =>
      convert([["color", createToken<"color">("md-sys-color-nope")]]),
    ).toThrow(/not a design token/);
  });
});

describe("the native hatch (contract 4.6)", () => {
  it("overrides a universal property in place, and adds the native-only ones", () => {
    const { style, order } = convert(
      [
        ["opacity", 0.5],
        ["width", "1rem"],
      ],
      {
        hatch: [
          ["width", 16],
          ["elevation", 3],
          ["includeFontPadding", false],
          ["shadowOffset", { width: 0, height: 2 }],
        ],
      },
    );

    expect(style).toEqual({
      opacity: 0.5,
      width: 16,
      elevation: 3,
      includeFontPadding: false,
      shadowOffset: { width: 0, height: 2 },
    });
    expect(order).toEqual([
      "opacity",
      "width",
      "elevation",
      "includeFontPadding",
      "shadowOffset",
    ]);
  });

  it("refuses a property that is neither universal nor native-only, naming it", () => {
    expect(() => convert([], { hatch: [["cursor", "pointer"]] })).toThrow(
      /BHT__X\.native\.cursor: "cursor" is not a native style property/,
    );
    expect(() =>
      convert([], { hatch: [["textAlignVertical", "middle"]] }),
    ).toThrow(/textAlignVertical/);
  });
});
