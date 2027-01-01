import { contrast } from "@behivetech/tokens/wcag";
import { colorNamesOf } from "./native-value.js";
import { nativeTokens } from "./native-tokens.js";
import { isToken, type TokenLike } from "./token-value.js";
import type { ColorScheme } from "./constants.js";

/*
 * The colors the accessibility checks compare (contract 7.4): a color is a design token, read from the
 * generated token table, or a `#rgb` / `#rrggbb` literal, or an `rgba()` that is measured over the surface under it. Anything else (`transparent`, `rgb()`, a `var()` the `web` hatch sets) cannot be measured and is reported as unknown, never guessed.
 */

/** The value of each token by custom property name, in one scheme. */
export type TokenTable = Readonly<Record<string, unknown>>;

/**
 * The token values a package is measured with: the registry's own, with the colors the package declares over them
 * (`blocks.theme`, read by `readTheme`). `declared` holds only what the package sets, so a hook that names one of
 * its tokens is read from it.
 */
export interface Theme {
  readonly light: TokenTable;
  readonly dark: TokenTable;
  readonly declared: { readonly light: TokenTable; readonly dark: TokenTable };
  /** The brand the colors are, named in a finding; set by a package's brand table (`blocks.brand`), not by an inline `blocks.theme`. */
  readonly brand?: string;
  /** Whether native renders these colors too: a brand table reaches native at run time (`BlockSchemeProvider`), an inline theme never does. */
  readonly native?: boolean;
  /** Set by `nativeTheme`: the colors are read as native reads them, where a hook is asked only by a brand accent's own name. */
  readonly onNative?: boolean;
}

/** The registry's token values with nothing declared: what a package that declares no theme is measured with. */
export const DEFAULT_THEME: Theme = {
  light: nativeTokens.light as TokenTable,
  dark: nativeTokens.dark as TokenTable,
  declared: { light: {}, dark: {} },
};

/** The token values native is measured with: the theme's when it is a brand (which native renders), else the registry's own. */
export const nativeTheme = (theme: Theme): Theme =>
  theme.native === true ? { ...theme, onNative: true } : DEFAULT_THEME;

/** A scheme as a finding names it: `light scheme`, and for a brand `light scheme of the behive brand`. */
export const schemeOf = (scheme: ColorScheme, theme: Theme): string =>
  theme.brand === undefined
    ? `${scheme} scheme`
    : `${scheme} scheme of the ${theme.brand} brand`;

/** A color that can be measured, and how to name it in a message. */
export interface Measured {
  readonly kind: "color";
  readonly hex: string;
  /** The token (`--md-sys-color-primary`) or the literal, so a failure names both sides. */
  readonly name: string;
}

/** A color that cannot be measured, and why. */
export interface Unknown {
  readonly kind: "unknown";
  readonly reason: string;
}

export type ColorResult = Measured | Unknown;

const SHORT_HEX = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i;
const LONG_HEX = /^#[0-9a-f]{6}$/i;

/** A `#rgb` or `#rrggbb` literal as `#rrggbb`, or `undefined` for any other text. */
export const hexOf = (text: string): string | undefined => {
  const short = SHORT_HEX.exec(text);
  let hex: string | undefined;

  if (short) {
    hex =
      `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase();
  } else if (LONG_HEX.test(text)) {
    hex = text.toLowerCase();
  }

  return hex;
};

const RGBA =
  /^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d+(?:\.\d+)?|\.\d+)\s*\)$/i;
const BYTE = 255;
/** No color literal is longer: a longer value is never matched against a pattern. */
const MAX_COLOR_LENGTH = 256;

/** A color as text: a `#hex` (opaque) or an `rgba()` with its alpha; `undefined` for anything else. */
const parse = (text: string): { hex: string; alpha: number } | undefined => {
  const trimmed = text.length > MAX_COLOR_LENGTH ? "" : text.trim();
  const rgba = RGBA.exec(trimmed);
  const hex = hexOf(trimmed);
  let parsed: { hex: string; alpha: number } | undefined;

  if (hex) {
    parsed = { hex, alpha: 1 };
  } else if (rgba) {
    const channels = [rgba[1], rgba[2], rgba[3]].map((part) =>
      Math.min(BYTE, Number(part)),
    );

    parsed = {
      hex: `#${channels.map((c) => c.toString(16).padStart(2, "0")).join("")}`,
      alpha: Math.min(1, Number(rgba[4])),
    };
  }

  return parsed;
};

/** `fg` at `alpha` over `bg`, as `#rrggbb`: what a translucent color shows on the surface under it. */
const blend = (fg: string, alpha: number, bg: string): string =>
  `#${[1, 3, 5]
    .map((at) => {
      const over = Number.parseInt(fg.slice(at, at + 2), 16);
      const under = Number.parseInt(bg.slice(at, at + 2), 16);

      return Math.round(over * alpha + under * (1 - alpha))
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;

/** The value of a token in a scheme, when the table has it as a color (`#hex` or `rgba()`). */
const tokenColor = (
  name: string,
  scheme: ColorScheme,
  theme: Theme,
): { hex: string; alpha: number } | undefined => {
  const table = theme[scheme];
  const value = Object.hasOwn(table, name) ? table[name] : undefined;

  return typeof value === "string" ? parse(value) : undefined;
};

/**
 * What a translucent color is measured over: the surface under it. A color with no alpha needs none.
 */
const settle = (
  color: { hex: string; alpha: number },
  name: string,
  under: Measured | undefined,
): ColorResult => {
  let result: ColorResult;

  if (color.alpha >= 1) {
    result = { kind: "color", hex: color.hex, name };
  } else if (under) {
    result = {
      kind: "color",
      hex: blend(color.hex, color.alpha, under.hex),
      name: `${name} over ${under.name}`,
    };
  } else {
    result = {
      kind: "unknown",
      reason: `${name} is translucent and no surface is declared to measure it over`,
    };
  }

  return result;
};

const fromToken = (
  token: TokenLike,
  scheme: ColorScheme,
  theme: Theme,
  under?: Measured,
): ColorResult => {
  let result: ColorResult;

  // on native a brand is asked for the names `colorNamesOf` lists, so any other hook renders its fallback
  const isAsked = !theme.onNative || colorNamesOf(token).includes(token.name);

  if (
    token.fallback &&
    !(isAsked && Object.hasOwn(theme.declared[scheme], token.name))
  ) {
    // a hook: the consumer may set it, so what is measured is the value it falls back to (unless the package's theme sets it)
    const inner = fromToken(token.fallback, scheme, theme, under);

    result =
      inner.kind === "color"
        ? { ...inner, name: `--${token.name} (default ${inner.name})` }
        : inner;
  } else {
    const found = tokenColor(token.name, scheme, theme);

    result = found
      ? settle(found, `--${token.name}`, under)
      : { kind: "unknown", reason: `--${token.name} is not a color token` };
  }

  return result;
};

/** Reads a color value of a definition as a color that can be measured in a scheme. */
export type ColorReader = (
  value: unknown,
  scheme: ColorScheme,
  under?: Measured,
) => ColorResult;

/**
 * A color reader over the token values of `theme`: the registry's, with a package's declared theme over them.
 *
 * @param theme The token values to measure with.
 * @returns A function that reads a token, a hook, a `#hex` or an `rgba()` literal (anything else is unknown) in a
 * scheme; `under` is the surface a translucent color (`rgba()` with an alpha under 1) is measured over, and
 * without one it is unknown.
 */
export const colorReader =
  (theme: Theme): ColorReader =>
  (value, scheme, under) => {
    let result: ColorResult;
    const parsed = typeof value === "string" ? parse(value) : undefined;

    if (isToken(value)) {
      result = fromToken(value, scheme, theme, under);
    } else if (parsed && typeof value === "string") {
      result = settle(parsed, value, under);
    } else {
      result = {
        kind: "unknown",
        reason: `${JSON.stringify(value)} is transparent, has alpha or is not a #hex or a token`,
      };
    }

    return result;
  };

/** Reads a color value with the registry's own token values (no theme). */
export const colorOf: ColorReader = colorReader(DEFAULT_THEME);

/**
 * The WCAG contrast ratio of two `#rrggbb` colors, 1 to 21: the helper the token generator already measures
 * the token scheme with (`@behivetech/tokens/wcag`), read from there so there is one formula.
 */
export const contrastRatio = (a: string, b: string): number => contrast(a, b);
