import { REM_DP } from "@behivetech/blocks.core/build";
import { failAt, type Where } from "./build-error.js";
import { nativeTokens } from "./native-tokens.js";
import { PROPERTY_SPECS } from "./property-specs.js";
import { isToken, type TokenLike } from "./token-value.js";
import { universalValue } from "./universal-value.js";
import { BOX_SIDES, type ColorScheme } from "./constants.js";

const PRECISION = 10_000;

/** One output property and its value. */
export type Pair = readonly [property: string, value: unknown];

/** What an entry is converted against. */
export interface NativeContext {
  readonly scheme: ColorScheme;
  /** The font size, in dp, an `em` letter spacing is multiplied by when the entry sets none itself. */
  readonly baseFontSize?: number;
  /** Whether `display: flex` gets `flexDirection: "row"`: true when the node's base entry sets no direction (4.3). */
  readonly row: boolean;
}

/**
 * The converted entry: its properties in the order written, which of them read a color token, and the name of
 * the token each of those read (`md-sys-color-outline-variant`, or a brand accent's `brand-red-vivid`), so the
 * runtime can give them a brand's color by that name (the entry itself holds the registry's color).
 */
export interface Converted {
  readonly style: ReadonlyMap<string, unknown>;
  readonly colors: ReadonlySet<string>;
  readonly names: ReadonlyMap<string, string | string[]>;
}

type Convert = (
  key: string,
  value: unknown,
  state: State,
  where: Where,
) => Pair[];

interface State {
  readonly ctx: NativeContext;
  readonly colors: Set<string>;
  readonly names: Map<string, string | string[]>;
  /** The names `color()` just read for the properties of the pair being written; `put` moves them to `names` with the value. */
  readonly fresh: Map<string, string | string[]>;
  fontSize?: number;
  /** The `borderStyle` the border tuples of this entry agree on (4.3: two sides may not differ). */
  tupleStyle?: unknown;
  /** Whether the entry being converted sets a `flexDirection` itself. */
  hasDirection?: boolean;
}

const round = (n: number): number => Math.round(n * PRECISION) / PRECISION;

/** The sides as React Native spells them inside a property name (`paddingTop`, `borderLeftWidth`). */
const SIDES = BOX_SIDES.map(
  (side) => `${side[0]?.toUpperCase()}${side.slice(1)}`,
);
const CORNERS = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"];

/**
 * The logical properties and the sides they write (contract 4.3). `Inline` and `Block` are two sides each, written
 * as those sides for the reason in the note on `spacing`; `Start` and `End` have no other native name.
 */
const LOGICAL: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  ["padding", "margin"].flatMap((base) => [
    [`${base}Inline`, [`${base}Left`, `${base}Right`]],
    [`${base}Block`, [`${base}Top`, `${base}Bottom`]],
    [`${base}InlineStart`, [`${base}Start`]],
    [`${base}InlineEnd`, [`${base}End`]],
    [`${base}BlockStart`, [`${base}Top`]],
    [`${base}BlockEnd`, [`${base}Bottom`]],
  ]),
);

/** The value of a token for the scheme; a hook is its fallback, since native has no cascade to set it (6.3). */
const resolveToken = (
  token: TokenLike,
  scheme: ColorScheme,
  where: Where,
): string | number => {
  const table = nativeTokens[scheme] as Readonly<
    Record<string, string | number>
  >;
  let value: string | number | undefined;

  if (token.fallback) {
    value = resolveToken(token.fallback, scheme, where);
  } else if (Object.hasOwn(table, token.name)) {
    value = table[token.name];
  }
  if (value === undefined) {
    throw failAt(
      where,
      `"${token.name}" is not a design token (use tokens.* or hook())`,
    );
  }

  return value;
};

/** A length as dp: px and numbers as written, rem times 16, a percentage and `auto` as they are. */
const dp = (value: unknown, state: State, where: Where): string | number => {
  let out: string | number;

  if (isToken(value)) {
    out = resolveToken(value, state.ctx.scheme, where);
  } else if (typeof value === "number") {
    out = value;
  } else {
    const text = String(value);

    if (text === "auto" || text.endsWith("%")) {
      out = text;
    } else {
      out = round(
        Number.parseFloat(text) * (text.endsWith("rem") ? REM_DP : 1),
      );
    }
  }

  return out;
};

/** The name of a hook that reads a brand accent (`brand-red-vivid`, `brand-on-green-container`): a brand sets it at run time. */
const BRAND_ACCENT = /^brand-[a-z][a-z0-9-]*$/;

/** The names a brand table keys the color of `token` by, in the order a brand is asked: a brand accent hook by its own name, then the token it falls back to; any other hook by the token it falls back to. */
export const colorNamesOf = (token: TokenLike): string[] => {
  const fallback = token.fallback ? colorNamesOf(token.fallback) : [];

  return token.fallback && !BRAND_ACCENT.test(token.name)
    ? fallback
    : [token.name, ...fallback];
};

/** What the entry records for a property: the one name, or the names a brand is asked in turn. */
const namesOf = (token: TokenLike): string | string[] => {
  const names = colorNamesOf(token);

  return names.length === 1 ? (names[0] as string) : names;
};

/** A color, as written, or the token's value for the scheme (which marks the property as reading a color token). */
const color = (
  value: unknown,
  property: string,
  state: State,
  where: Where,
): unknown => {
  let out = value;

  if (isToken(value)) {
    out = resolveToken(value, state.ctx.scheme, where);
    state.fresh.set(property, namesOf(value));
  }

  return out;
};

/** A value that is a number, a keyword or a token of that kind: a token is its resolved value. */
const plain = (value: unknown, state: State, where: Where): unknown =>
  isToken(value) ? resolveToken(value, state.ctx.scheme, where) : value;

/** One to four values expanded the way CSS expands `padding`: top, right, bottom, left. */
const sidesOf = <T>(values: readonly T[]): T[] => {
  const top = values[0] as T;
  const right = values[1] ?? top;

  return [top, right, values[2] ?? top, values[3] ?? right];
};

const asList = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [value];

const named = (names: readonly string[], values: readonly unknown[]): Pair[] =>
  names.map((name, index) => [name, values[index]] as const);

/*
 * Every box shorthand is written as its four sides in every entry (padding, margin, inset, borderWidth,
 * borderColor, borderRadius, border and `gap`), never as `padding: 8` or `paddingVertical: 4`.
 *
 * Why: React Native ranks a longhand above its shorthand whatever the order they are written in
 * (`paddingTop` beats `paddingVertical` beats `padding`), unlike CSS, where the later declaration wins.
 * An entry that wrote `padding: 0` over an earlier entry's `paddingVertical: 4` would lose, so the
 * Button's `iconOnly` would keep its size padding on native while the web gets 0. With the same four
 * longhands in every entry, a later entry always overrides an earlier one, as on the web.
 */

/** One to four values by the number of values CSS expands them by: top, right, bottom, left. */
const fourSides = (
  names: readonly string[],
  values: readonly unknown[],
): Pair[] => named(names, sidesOf(values));

/** `padding` and `margin`: one to four values, written as the four sides. */
const spacing: Convert = (key, value, state, where) =>
  fourSides(
    SIDES.map((side) => `${key}${side}`),
    asList(value).map((item) => dp(item, state, where)),
  );

/** `gap`: one value is the row and the column gap, a pair is `[row, column]`. */
const gap: Convert = (_key, value, state, where) => {
  const [row, column = row] = asList(value).map((item) =>
    dp(item, state, where),
  );

  return [
    ["rowGap", row],
    ["columnGap", column],
  ];
};

const inset: Convert = (_key, value, state, where) =>
  fourSides(
    SIDES.map((side) => side.toLowerCase()),
    asList(value).map((item) => dp(item, state, where)),
  );

/** `borderWidth`, `borderColor`: one to four values, written as the four sides. */
const borderBox =
  (suffix: "Width" | "Color"): Convert =>
  (_key, value, state, where) => {
    const names = SIDES.map((side) => `border${side}${suffix}`);
    const items = sidesOf(asList(value));

    return named(
      names,
      items.map((item, index) =>
        suffix === "Width"
          ? dp(item, state, where)
          : color(item, names[index] as string, state, where),
      ),
    );
  };

/** `borderRadius`: one to four values, written as the four corners in CSS order. */
const borderRadius: Convert = (_key, value, state, where) => {
  const items = asList(value).map((item) => dp(item, state, where));
  const [first, second = first, third = first, fourth = second] = items;

  return named(
    CORNERS.map((corner) => `border${corner}Radius`),
    [first, second, third, fourth],
  );
};

/** `border: [width, style, color]` is the four sides' width and color and the one `borderStyle`; a side is that side's. */
const borderTuple: Convert = (key, value, state, where) => {
  const [width, style, tone] = value as [unknown, unknown, unknown];
  const sides = key === "border" ? SIDES : [key.slice("border".length)];
  const widths: Pair[] = sides.map((side) => [
    `border${side}Width`,
    dp(width, state, where),
  ]);
  const colors: Pair[] = sides.map((side) => [
    `border${side}Color`,
    color(tone, `border${side}Color`, state, where),
  ]);
  const stylePair: Pair = ["borderStyle", style];

  if (state.tupleStyle !== undefined && state.tupleStyle !== style) {
    throw failAt(
      where,
      `borders with different styles ("${String(state.tupleStyle)}" and "${String(style)}") in one entry cannot be written on native: React Native has one borderStyle`,
    );
  }
  state.tupleStyle = style;

  // `border` writes width, style, color; a side writes width, color, style (contract 4.3)
  return key === "border"
    ? [...widths, stylePair, ...colors]
    : [...widths, ...colors, stylePair];
};

/*
 * A flex container is a row by default on the web and a column in React Native, so `display: flex` is written
 * with `flexDirection: "row"` (contract 4.3). Only when neither this entry nor the node's base entry sets a
 * direction: then the row is the default the web would have, and a variant that sets a direction (later in the
 * plan) still overrides it. A base that sets `column` has no row written in a variant that adds `display: flex`.
 */
const display: Convert = (_key, value, state) =>
  value === "none"
    ? [["display", "none"]]
    : [
        ["display", "flex"],
        ...(state.ctx.row && !state.hasDirection
          ? ([["flexDirection", "row"]] as Pair[])
          : []),
      ];

/** An `em` letter spacing is em times the entry's font size, else the node's base entry's (4.3). */
const letterSpacing: Convert = (key, value, state, where) => {
  let em: number | undefined;
  let out: unknown = value;

  if (isToken(value)) {
    em = resolveToken(value, state.ctx.scheme, where) as number;
  } else if (typeof value === "string" && value.endsWith("em")) {
    em = Number.parseFloat(value);
  } else if (typeof value === "string") {
    out = Number.parseFloat(value);
  }
  if (em !== undefined) {
    const size = state.fontSize ?? state.ctx.baseFontSize;

    if (size === undefined) {
      throw failAt(
        where,
        "an em letter spacing needs a fontSize in the same entry or in the node's base entry to multiply by (contract 4.3)",
      );
    }
    out = round(em * size);
  }

  return [[key, out]];
};

const fontFamily: Convert = (key, value, state, where) => [
  [key, plain(value, state, where)],
];

const transform: Convert = (key, value) => [[key, value]];

/** How each property that is not read by its spec alone is converted (contract 4.3). */
const SPECIAL: Readonly<Record<string, Convert>> = {
  padding: spacing,
  margin: spacing,
  gap,
  inset,
  borderWidth: borderBox("Width"),
  borderColor: borderBox("Color"),
  borderRadius,
  border: borderTuple,
  borderTop: borderTuple,
  borderRight: borderTuple,
  borderBottom: borderTuple,
  borderLeft: borderTuple,
  display,
  letterSpacing,
  fontFamily,
  transform,
};

/** Colors as written or resolved; every other kind a token can stand for is resolved the same way. */
const bySpec: Convert = (key, value, state, where) => {
  const spec = PROPERTY_SPECS[key];
  const sides = Object.hasOwn(LOGICAL, key) ? LOGICAL[key] : undefined;
  const property = key;
  let out: unknown;

  if (sides) {
    out = dp(value, state, where);

    return sides.map((side) => [side, out] as const);
  }
  if (spec?.kind === "length") {
    out = dp(value, state, where);
  } else if (spec?.kind === "color") {
    out = color(value, property, state, where);
  } else {
    out = plain(value, state, where);
  }

  return [[property, out]];
};

const finite = (value: unknown, where: Where): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw failAt(where, `${JSON.stringify(value)} is not a finite number`);
  }

  return value;
};

/** The native-only properties the `native` hatch takes besides the universal ones (4.6), each checked. */
const NATIVE_ONLY: Readonly<
  Record<string, (value: unknown, state: State, where: Where) => unknown>
> = {
  elevation: (value, state, where) => finite(plain(value, state, where), where),
  shadowOpacity: (value, state, where) =>
    finite(plain(value, state, where), where),
  shadowRadius: (value, state, where) =>
    finite(plain(value, state, where), where),
  shadowColor: (value, state, where) =>
    color(value, "shadowColor", state, where),
  shadowOffset: (value, _state, where) => {
    const offset = value as { width?: unknown; height?: unknown } | null;

    finite(offset?.width, where);
    finite(offset?.height, where);

    return { width: offset?.width, height: offset?.height };
  },
  includeFontPadding: (value, _state, where) => {
    if (typeof value !== "boolean") {
      throw failAt(where, "includeFontPadding is true or false");
    }

    return value;
  },
  textAlignVertical: (value, _state, where) => {
    if (!["auto", "top", "bottom", "center"].includes(String(value))) {
      throw failAt(where, "textAlignVertical is auto, top, bottom or center");
    }

    return value;
  },
};

/**
 * Writes `pair` into `style`, in place when the property is already there, so a later value overrides (4.6). The
 * property reads a color token, and has that token's name, only while the value last written is a token's: a
 * literal that replaces it drops both.
 */
const put = (style: Map<string, unknown>, pair: Pair, state: State): void => {
  const names = state.fresh.get(pair[0]);

  style.set(pair[0], pair[1]);
  if (names === undefined) {
    state.names.delete(pair[0]);
    state.colors.delete(pair[0]);
  } else {
    state.names.set(pair[0], names);
    state.colors.add(pair[0]);
  }
};

/** Writes the pairs one property converted to, then forgets the names that conversion read. */
const putAll = (
  style: Map<string, unknown>,
  pairs: readonly Pair[],
  state: State,
): void => {
  pairs.forEach((pair) => put(style, pair, state));
  state.fresh.clear();
};

/** The shorthands that take one to four lengths, which the `native` hatch may write in dp too. */
const BOX_LENGTHS = ["padding", "margin", "gap", "inset"];

/**
 * One property of the universal subset, validated as the web builder does, then converted. In the `native`
 * hatch a length is in dp, so a finite number is valid for any length property (the web's px rule is for CSS).
 */
const universal = (
  key: string,
  value: unknown,
  state: State,
  where: Where,
  inHatch = false,
): Pair[] => {
  const isDp = (item: unknown): boolean =>
    typeof item === "number" && Number.isFinite(item);
  const dpLength =
    inHatch &&
    PROPERTY_SPECS[key]?.kind === "length" &&
    (isDp(value) ||
      (BOX_LENGTHS.includes(key) &&
        Array.isArray(value) &&
        value.length > 0 &&
        value.every(isDp)));

  if (!dpLength) {
    universalValue(key, value, where);
  }

  return (SPECIAL[key] ?? bySpec)(key, value, state, where);
};

/** The `native` hatch's own properties: a universal property overrides the entry's, a native-only one is added. */
const hatch = (
  style: Map<string, unknown>,
  pairs: readonly Pair[],
  state: State,
  where: Where,
): void => {
  // the hatch overrides the entry's own borders, so it starts afresh
  state.tupleStyle = undefined;
  for (const [key, value] of pairs) {
    const at = { file: where.file, path: `${where.path}.native.${key}` };
    const only = Object.hasOwn(NATIVE_ONLY, key) ? NATIVE_ONLY[key] : undefined;
    const converted: Pair[] =
      only !== undefined
        ? [[key, only(value, state, at)]]
        : Object.hasOwn(PROPERTY_SPECS, key)
          ? universal(key, value, state, at, true)
          : [];

    if (converted.length === 0) {
      throw failAt(
        at,
        `"${key}" is not a native style property (the universal subset, or elevation, shadowColor, shadowOffset, shadowOpacity, shadowRadius, includeFontPadding, textAlignVertical)`,
      );
    }
    putAll(style, converted, state);
  }
};

/** The font size an entry sets, in dp, before the rest of it is converted (an `em` letter spacing reads it). */
const fontSizeOf = (
  pairs: readonly Pair[],
  state: State,
  where: Where,
): number | undefined => {
  const found = pairs.find(([key]) => key === "fontSize");

  return found
    ? (dp(found[1], state, {
        file: where.file,
        path: `${where.path}.fontSize`,
      }) as number)
    : undefined;
};

/**
 * Converts one entry's universal properties, then the `native` hatch's, for one scheme (contract 4.3, 4.6):
 * shorthands expanded, units in dp, tokens resolved, `display: flex` with its row direction.
 *
 * @param pairs The universal properties in the order written.
 * @param hatchPairs The `native` hatch's properties in the order written.
 * @param ctx The scheme, the node's base font size and the row rule.
 * @param where The entry's place, for errors.
 * @throws BuildError naming the key when a value cannot be written on native.
 */
export const convertEntry = (
  pairs: readonly Pair[],
  hatchPairs: readonly Pair[],
  ctx: NativeContext,
  where: Where,
): Converted => {
  const state: State = {
    ctx,
    colors: new Set(),
    names: new Map(),
    fresh: new Map(),
  };
  const style = new Map<string, unknown>();

  state.fontSize =
    fontSizeOf(hatchPairs, state, where) ?? fontSizeOf(pairs, state, where);
  state.hasDirection = [...pairs, ...hatchPairs].some(
    ([key]) => key === "flexDirection",
  );
  for (const [key, value] of pairs) {
    const at = { file: where.file, path: `${where.path}.${key}` };

    putAll(style, universal(key, value, state, at), state);
  }
  hatch(style, hatchPairs, state, where);

  return { style, colors: state.colors, names: state.names };
};

/** The font size of an entry in dp, or `undefined` when it sets none: what an em letter spacing in a variant falls back to. */
export const fontSizeOfEntry = (
  pairs: readonly Pair[],
  ctx: NativeContext,
  where: Where,
): number | undefined =>
  fontSizeOf(
    pairs,
    { ctx, colors: new Set(), names: new Map(), fresh: new Map() },
    where,
  );
