/**
 * The one token source. Every value a block can refer to is described here once, from the same tables
 * and the same color schemes `sheets.mjs` writes `tokens.scss` from, as records that
 * `tokenModules.mjs` turns into the typed token object, the web fallbacks and the native token object.
 *
 * A record is `{ name, path, kind, web, native }`: `name` is the custom property without its dashes,
 * `path` is where it sits in `tokens` (contract 6.1: drop `--md-sys-`, the first word is the group, the
 * rest is camelCase), `web` is the light value as CSS (the `var()` fallback) and `native` is the
 * resolved `{ light, dark }` pair (colors as hex, lengths in dp, fonts as the first family, weights
 * as strings, tracking as an em number, durations in milliseconds, shadows as the CSS box-shadow string).
 */
import { fontStack, typeWeight } from "./brandOptions.mjs";
import { OPTIONS, SOURCE, TERTIARY } from "./config.mjs";
import { colorValues, kebab, num, scheme } from "./scheme.mjs";
import {
  DURATION,
  EASING,
  ELEVATION,
  FONTS,
  ON_SCRIM_OUTLINE,
  SHAPE,
  SPACING,
  STATE_LAYER,
  STATUS_TEXT,
  STATUS_TONE,
  TYPE_SCALE,
  isHeadingRole,
} from "./tokenTables.mjs";

/** The root font size `rem` is converted with, in px (dp on native). */
export const REM_BASE_PX = 16;

/** `label-large` -> `labelLarge`; digits stay attached (`short-2` -> `short2`). */
export const camel = (kebabName) =>
  kebabName.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

/** `rem` or `px` text (or a bare `0`) as a number of dp. */
const lengthToDp = (css) => {
  const value = Number.parseFloat(css);
  return css.endsWith("rem") ? Number(num(value * REM_BASE_PX)) : value;
};

/** One record whose native value is the same in both schemes. */
const shared = (name, path, kind, web, native) => ({
  name,
  path,
  kind,
  web,
  native: { light: native, dark: native },
});

/** The type scale with every part as the sheet writes it: `size` and `lineHeight` in rem, `tracking` in em. */
export const typeRoles = () =>
  TYPE_SCALE.map(([name, size, line, weight, trackPx]) => ({
    name,
    heading: isHeadingRole(name),
    size: `${num(size / REM_BASE_PX)}rem`,
    lineHeight: `${num(line / REM_BASE_PX)}rem`,
    weight: String(typeWeight(OPTIONS, name, weight)),
    tracking: `${num(trackPx / size)}em`,
  }));

/** The three font stacks: web value (the stack) and native value (its first family). */
const fonts = () => {
  const family = (kind, option) => ({
    web: option ? fontStack(option) : FONTS[kind].stack,
    native: option ?? FONTS[kind].first,
  });
  return {
    body: family("body", OPTIONS.bodyFont),
    heading: family("heading", OPTIONS.headingFont),
    mono: { web: FONTS.mono.stack, native: FONTS.mono.first },
  };
};

/** Records for the color roles: the only ones whose native value differs between schemes. */
const colorRecords = () => {
  const dark = new Map(colorValues(scheme(SOURCE, TERTIARY, true)));
  return colorValues(scheme(SOURCE, TERTIARY, false)).map(([role, hex]) => ({
    name: `md-sys-color-${kebab(role)}`,
    path: ["color", role],
    kind: "color",
    web: hex,
    native: { light: hex, dark: dark.get(role) },
  }));
};

/** The outline over an image under a scrim (`--color-on-scrim-outline`): one value in both schemes, as `onScrim` is. */
const scrimRecords = () => [
  shared(
    "color-on-scrim-outline",
    ["color", "onScrimOutline"],
    "color",
    ON_SCRIM_OUTLINE,
    ON_SCRIM_OUTLINE,
  ),
];

/**
 * Records for the status colors, which have no MD3 role: the vivid tone of a stripe or a border (`--color-success`,
 * one value in both), the text and graphic color (`--color-success-text`, a light and a dark value) and the tint a
 * Badge sits on (`--color-success-surface`, one translucent value in both).
 */
const statusRecords = () => [
  ...STATUS_TONE.map(([status, tone]) =>
    shared(`color-${status}`, ["color", status], "color", tone, tone),
  ),
  ...STATUS_TEXT.flatMap(([status, light, dark, tint]) => [
    {
      name: `color-${status}-text`,
      path: ["color", camel(`${status}-text`)],
      kind: "color",
      web: light,
      native: { light, dark },
    },
    {
      name: `color-${status}-surface`,
      path: ["color", camel(`${status}-surface`)],
      kind: "color",
      web: tint,
      native: { light: tint, dark: tint },
    },
  ]),
];

/** The five typescale records of one role. */
const roleRecords = (role, stack) => {
  const prefix = `md-sys-typescale-${role.name}`;
  const group = camel(role.name);
  return [
    shared(
      `${prefix}-font`,
      ["type", group, "font"],
      "font",
      stack.web,
      stack.native,
    ),
    shared(
      `${prefix}-size`,
      ["type", group, "size"],
      "length",
      role.size,
      lengthToDp(role.size),
    ),
    shared(
      `${prefix}-line-height`,
      ["type", group, "lineHeight"],
      "length",
      role.lineHeight,
      lengthToDp(role.lineHeight),
    ),
    shared(
      `${prefix}-weight`,
      ["type", group, "weight"],
      "weight",
      role.weight,
      role.weight,
    ),
    shared(
      `${prefix}-tracking`,
      ["type", group, "tracking"],
      "tracking",
      role.tracking,
      Number.parseFloat(role.tracking),
    ),
  ];
};

/** Records for the three font families and every role's five typescale parts. */
const typeRecords = () => {
  const stacks = fonts();
  const families = Object.entries(stacks).map(([kind, { web, native }]) =>
    shared(
      `md-sys-typescale-${kind}-font`,
      ["type", `${kind}Font`],
      "font",
      web,
      native,
    ),
  );
  const roles = typeRoles().flatMap((role) =>
    roleRecords(role, stacks[role.heading ? "heading" : "body"]),
  );
  return [...families, ...roles];
};

/** Records for elevation, shape, state layers, motion and spacing. */
const systemRecords = () => [
  ...ELEVATION.map(([level, v]) =>
    shared(
      `md-sys-elevation-${level}`,
      ["elevation", `level${level}`],
      "shadow",
      v,
      v,
    ),
  ),
  ...SHAPE.map(([n, v]) =>
    shared(
      `md-sys-shape-corner-${n}`,
      ["shape", camel(`corner-${n}`)],
      "length",
      v,
      lengthToDp(v),
    ),
  ),
  ...STATE_LAYER.map(([n, v]) =>
    shared(
      `md-sys-state-${n}-opacity`,
      ["state", camel(`${n}-opacity`)],
      "number",
      v,
      Number(v),
    ),
  ),
  ...EASING.map(([n, v]) =>
    shared(
      `md-sys-motion-easing-${n}`,
      ["motion", camel(`easing-${n}`)],
      "easing",
      v,
      v,
    ),
  ),
  ...DURATION.map(([n, v]) =>
    shared(
      `md-sys-motion-duration-${n}`,
      ["motion", camel(`duration-${n}`)],
      "duration",
      v,
      Number.parseFloat(v),
    ),
  ),
  ...SPACING.map(([step, v]) =>
    shared(`spacing-${step}`, ["spacing", step], "length", v, lengthToDp(v)),
  ),
];

/**
 * Every token a block can refer to. Elevation is a `shadow` token (contract D25): its value is the
 * CSS box-shadow string, the same on the web and on native and in both schemes.
 */
export const tokenModel = () => [
  ...colorRecords(),
  ...statusRecords(),
  ...scrimRecords(),
  ...typeRecords(),
  ...systemRecords(),
];
