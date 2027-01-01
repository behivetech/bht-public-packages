/*
 * The style vocabulary of a block: tokens and the universal subset of style properties (contract
 * 563, sections 4 and 6). Copied from the contract's `types.ts` without change, so the compiler
 * rejects exactly what the contract says it rejects. The generated `tokens`
 * object is in `tokens.ts`, `web` and `native` are #571: this file holds only the types.
 */

import type { Token, TokenKind } from "./token-types.js";

// One declaration of a token: the generated `tokens` module and this file share it.
export type { Token, TokenKind };

/** A length: a number is px on the web and dp on native; `rem` is 16 on native. */
export type Length =
  number | `${number}px` | `${number}rem` | `${number}%` | Token<"length">;

/** A length or `auto`. */
export type LengthAuto = Length | "auto";

export type Color =
  | `#${string}`
  | `rgb(${string})`
  | `rgba(${string})`
  | `hsl(${string})`
  | `hsla(${string})`
  | "transparent"
  | Token<"color">;

export type NumberValue = number | Token<"number">;

/** One to four values in CSS order (top right bottom left); native expands them. */
export type Box<T> =
  T | readonly [T, T] | readonly [T, T, T] | readonly [T, T, T, T];

export type FontWeight =
  | "100"
  | "200"
  | "300"
  | "400"
  | "500"
  | "600"
  | "700"
  | "800"
  | "900"
  | "normal"
  | "bold"
  | Token<"weight">;

/** `[width, style, color]`, the shorthand of one border (or of one side of it). */
export type BorderSide = readonly [
  Length,
  "solid" | "dotted" | "dashed",
  Color,
];

export type Transform = ReadonlyArray<
  | { readonly translateX: number }
  | { readonly translateY: number }
  | { readonly scale: number }
  | { readonly rotate: `${number}deg` }
>;

/** Every property valid on both platforms. Anything else is web-only (in `web`) or native-only (in `native`). */
export interface UniversalStyle {
  // layout
  display?: "flex" | "inline-flex" | "none";
  flexDirection?: "row" | "column" | "row-reverse" | "column-reverse";
  flexWrap?: "nowrap" | "wrap" | "wrap-reverse";
  flex?: number;
  flexGrow?: number;
  flexShrink?: number;
  flexBasis?: LengthAuto;
  alignItems?: "flex-start" | "flex-end" | "center" | "stretch" | "baseline";
  alignSelf?:
    "auto" | "flex-start" | "flex-end" | "center" | "stretch" | "baseline";
  alignContent?:
    | "flex-start"
    | "flex-end"
    | "center"
    | "stretch"
    | "space-between"
    | "space-around";
  justifyContent?:
    | "flex-start"
    | "flex-end"
    | "center"
    | "space-between"
    | "space-around"
    | "space-evenly";
  gap?: Box<Length> & (Length | readonly [Length, Length]);
  rowGap?: Length;
  columnGap?: Length;
  position?: "relative" | "absolute";
  top?: LengthAuto;
  right?: LengthAuto;
  bottom?: LengthAuto;
  left?: LengthAuto;
  inset?: Box<LengthAuto>;
  zIndex?: number;
  overflow?: "visible" | "hidden" | "scroll";
  aspectRatio?: number;
  width?: LengthAuto;
  height?: LengthAuto;
  minWidth?: Length;
  minHeight?: Length;
  maxWidth?: Length;
  maxHeight?: Length;
  // spacing
  margin?: Box<LengthAuto>;
  marginTop?: LengthAuto;
  marginRight?: LengthAuto;
  marginBottom?: LengthAuto;
  marginLeft?: LengthAuto;
  marginInline?: LengthAuto;
  marginBlock?: LengthAuto;
  marginInlineStart?: LengthAuto;
  marginInlineEnd?: LengthAuto;
  marginBlockStart?: LengthAuto;
  marginBlockEnd?: LengthAuto;
  padding?: Box<Length>;
  paddingTop?: Length;
  paddingRight?: Length;
  paddingBottom?: Length;
  paddingLeft?: Length;
  paddingInline?: Length;
  paddingBlock?: Length;
  paddingInlineStart?: Length;
  paddingInlineEnd?: Length;
  paddingBlockStart?: Length;
  paddingBlockEnd?: Length;
  // border and outline
  border?: BorderSide;
  borderTop?: BorderSide;
  borderRight?: BorderSide;
  borderBottom?: BorderSide;
  borderLeft?: BorderSide;
  borderWidth?: Box<Length>;
  borderColor?: Box<Color>;
  borderStyle?: "solid" | "dotted" | "dashed";
  borderTopWidth?: Length;
  borderRightWidth?: Length;
  borderBottomWidth?: Length;
  borderLeftWidth?: Length;
  borderTopColor?: Color;
  borderRightColor?: Color;
  borderBottomColor?: Color;
  borderLeftColor?: Color;
  borderRadius?: Box<Length>;
  borderTopLeftRadius?: Length;
  borderTopRightRadius?: Length;
  borderBottomRightRadius?: Length;
  borderBottomLeftRadius?: Length;
  outlineWidth?: Length;
  outlineStyle?: "solid" | "dotted" | "dashed";
  outlineColor?: Color;
  outlineOffset?: Length;
  // appearance
  backgroundColor?: Color;
  opacity?: NumberValue;
  /** A shadow token (`tokens.elevation.level1`) or `"none"`; native writes React Native's `boxShadow` (D25). */
  boxShadow?: Token<"shadow"> | "none";
  transform?: Transform;
  pointerEvents?: "auto" | "none";
  // text (inherited on the web; the native builder emulates it, section 5.4)
  color?: Color;
  fontFamily?: Token<"font">;
  fontSize?: Length;
  fontWeight?: FontWeight;
  fontStyle?: "normal" | "italic";
  letterSpacing?: number | `${number}px` | `${number}em` | Token<"tracking">;
  lineHeight?: Length;
  textAlign?: "left" | "right" | "center" | "justify";
  textDecorationLine?:
    "none" | "underline" | "line-through" | "underline line-through";
  textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
}
