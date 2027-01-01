import { UNIVERSAL_STYLE_KEYS } from "@behivetech/blocks.core/build";
import { BORDER_STYLES } from "./constants.js";

/**
 * How the value of each universal property is read and written (contract 563, section 4). One table,
 * so a property is described once; `property-specs.test.ts` fails when it and `UNIVERSAL_STYLE_KEYS`
 * drift apart.
 */
export type Spec =
  | { readonly kind: "length"; readonly auto?: true }
  | { readonly kind: "color" }
  | { readonly kind: "number" }
  | { readonly kind: "keyword"; readonly words: readonly string[] }
  | { readonly kind: "weight" }
  | { readonly kind: "letterSpacing" }
  | { readonly kind: "font" }
  | { readonly kind: "shadow" }
  | { readonly kind: "transform" }
  | { readonly kind: "border" };

/** Properties that take one to four values in CSS order (`padding: [a, b]`); `gap` takes one or two. */
export const BOX_PROPERTIES: Readonly<Record<string, number>> = {
  gap: 2,
  inset: 4,
  margin: 4,
  padding: 4,
  borderWidth: 4,
  borderColor: 4,
  borderRadius: 4,
};

const keyword = (...words: string[]): Spec => ({ kind: "keyword", words });

const LENGTH: Spec = { kind: "length" };
const LENGTH_AUTO: Spec = { kind: "length", auto: true };
const COLOR: Spec = { kind: "color" };
const NUMBER: Spec = { kind: "number" };
const BORDER_STYLE = keyword(...BORDER_STYLES);
const BORDER: Spec = { kind: "border" };

const ALIGN = ["flex-start", "flex-end", "center", "stretch", "baseline"];

const GROUPS: ReadonlyArray<readonly [Spec, readonly string[]]> = [
  [
    LENGTH_AUTO,
    [
      "flexBasis",
      "top",
      "right",
      "bottom",
      "left",
      "inset",
      "width",
      "height",
      "margin",
      "marginTop",
      "marginRight",
      "marginBottom",
      "marginLeft",
      "marginInline",
      "marginBlock",
      "marginInlineStart",
      "marginInlineEnd",
      "marginBlockStart",
      "marginBlockEnd",
    ],
  ],
  [
    LENGTH,
    [
      "gap",
      "rowGap",
      "columnGap",
      "minWidth",
      "minHeight",
      "maxWidth",
      "maxHeight",
      "padding",
      "paddingTop",
      "paddingRight",
      "paddingBottom",
      "paddingLeft",
      "paddingInline",
      "paddingBlock",
      "paddingInlineStart",
      "paddingInlineEnd",
      "paddingBlockStart",
      "paddingBlockEnd",
      "borderWidth",
      "borderTopWidth",
      "borderRightWidth",
      "borderBottomWidth",
      "borderLeftWidth",
      "borderRadius",
      "borderTopLeftRadius",
      "borderTopRightRadius",
      "borderBottomRightRadius",
      "borderBottomLeftRadius",
      "outlineWidth",
      "outlineOffset",
      "fontSize",
      "lineHeight",
    ],
  ],
  [
    COLOR,
    [
      "borderColor",
      "borderTopColor",
      "borderRightColor",
      "borderBottomColor",
      "borderLeftColor",
      "outlineColor",
      "backgroundColor",
      "color",
    ],
  ],
  [
    NUMBER,
    ["flex", "flexGrow", "flexShrink", "zIndex", "aspectRatio", "opacity"],
  ],
  [
    BORDER,
    ["border", "borderTop", "borderRight", "borderBottom", "borderLeft"],
  ],
  [BORDER_STYLE, ["borderStyle", "outlineStyle"]],
  [keyword("flex", "inline-flex", "none"), ["display"]],
  [
    keyword("row", "column", "row-reverse", "column-reverse"),
    ["flexDirection"],
  ],
  [keyword("nowrap", "wrap", "wrap-reverse"), ["flexWrap"]],
  [keyword(...ALIGN), ["alignItems"]],
  [keyword("auto", ...ALIGN), ["alignSelf"]],
  [
    keyword(
      "flex-start",
      "flex-end",
      "center",
      "stretch",
      "space-between",
      "space-around",
    ),
    ["alignContent"],
  ],
  [
    keyword(
      "flex-start",
      "flex-end",
      "center",
      "space-between",
      "space-around",
      "space-evenly",
    ),
    ["justifyContent"],
  ],
  [keyword("relative", "absolute"), ["position"]],
  [keyword("visible", "hidden", "scroll"), ["overflow"]],
  [{ kind: "shadow" }, ["boxShadow"]],
  [{ kind: "transform" }, ["transform"]],
  [keyword("auto", "none"), ["pointerEvents"]],
  [{ kind: "font" }, ["fontFamily"]],
  [{ kind: "weight" }, ["fontWeight"]],
  [keyword("normal", "italic"), ["fontStyle"]],
  [{ kind: "letterSpacing" }, ["letterSpacing"]],
  [keyword("left", "right", "center", "justify"), ["textAlign"]],
  [
    keyword("none", "underline", "line-through", "underline line-through"),
    ["textDecorationLine"],
  ],
  [keyword("none", "uppercase", "lowercase", "capitalize"), ["textTransform"]],
];

/** The spec of every universal property, by key. */
export const PROPERTY_SPECS: Readonly<Record<string, Spec>> =
  Object.fromEntries(
    GROUPS.flatMap(([spec, keys]) => keys.map((key) => [key, spec] as const)),
  );

/** The universal keys the table does not describe: empty, or the table is incomplete. */
export const undescribedKeys = (): string[] =>
  UNIVERSAL_STYLE_KEYS.filter((key) => !(key in PROPERTY_SPECS));
