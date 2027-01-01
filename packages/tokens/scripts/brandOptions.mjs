/**
 * The opt-in brand options of `generateTokens.mjs`: the neon tone map, the
 * neutral tone ladder, accent families and the type-face and weight overrides.
 * The options themselves are documented in `options.md`.
 *
 * Every option is `null` (or empty) when unset, and every function here does
 * nothing for an unset one. That is what keeps a run without any of them
 * identical to the generator's output before they existed.
 */
import { isAbsolute, relative } from "node:path";
import {
  Hct,
  TonalPalette,
  argbFromHex,
  hexFromArgb,
} from "@material/material-color-utilities";
import { NEUTRAL_TONES } from "./neutralTones.mjs";
import { isHeadingRole } from "./tokenTables.mjs";
import { MIN_TEXT_CONTRAST, contrast } from "./wcag.mjs";

/** Chroma that makes `fromHueAndChroma` return the most saturated color the gamut allows at each tone. */
const NEON_CHROMA = 200;
/** The tone the dark containers sit at; light roles are capped at LIGHT_ROLE_MAX_TONE. */
const DARK_CONTAINER_TONE = 30;
const LIGHT_ROLE_MAX_TONE = 40;
/** Neutral-variant chroma is the neutral chroma plus this, the MD3 default spread. */
const NEUTRAL_VARIANT_EXTRA_CHROMA = 8;
const BLACK = "#000000";
const PURE_WHITE = "#ffffff";
const WHITE_TONE = 100;
/** The weight a role has when MD3 says "medium", which `BRAND_MEDIUM_WEIGHT` replaces. */
const MD3_MEDIUM_WEIGHT = 500;

/** The palette a neon seed owns: its hue at maximum chroma. */
export const neonPalette = (seed) =>
  TonalPalette.fromHueAndChroma(
    Hct.fromInt(argbFromHex(seed)).hue,
    NEON_CHROMA,
  );

const toneHex = (palette, tone) =>
  hexFromArgb(palette.tone(tone)).toLowerCase();

/**
 * The four values of one hue family under the neon tone map: the role, its
 * on-color, its container and the on-color of the container.
 */
const neonFamily = (seed, isDark, onContainerWhite = false, name = "") => {
  const palette = neonPalette(seed);
  const white = toneHex(palette, WHITE_TONE);
  const blackOrWhite = (fill) =>
    contrast(BLACK, fill) >= MIN_TEXT_CONTRAST ? BLACK : white;
  const lowerSeed = seed.toLowerCase();
  let family;
  if (isDark) {
    const container = toneHex(palette, DARK_CONTAINER_TONE);
    // `BRAND_ON_CONTAINER=white`: pure white text on every dark container, never the seed.
    if (
      onContainerWhite &&
      contrast(PURE_WHITE, container) < MIN_TEXT_CONTRAST
    ) {
      throw new Error(
        `BRAND_ON_CONTAINER=white: white on the ${name} container ${container} is ${contrast(PURE_WHITE, container).toFixed(2)}:1, under ${MIN_TEXT_CONTRAST}:1.`,
      );
    }
    family = {
      base: lowerSeed,
      on: blackOrWhite(seed),
      container,
      onContainer: onContainerWhite
        ? PURE_WHITE
        : contrast(seed, container) >= MIN_TEXT_CONTRAST
          ? lowerSeed
          : white,
    };
  } else {
    const seedTone = Hct.fromInt(argbFromHex(seed)).tone;
    family = {
      base: toneHex(palette, Math.min(seedTone, LIGHT_ROLE_MAX_TONE)),
      on: white,
      container: lowerSeed,
      onContainer: blackOrWhite(seed),
    };
  }
  return family;
};

/** The four MD roles of a family as `{ role: hex }`, e.g. primary, onPrimary, ... */
const roleOverrides = (name, seed, isDark, onContainerWhite) => {
  const { base, on, container, onContainer } = neonFamily(
    seed,
    isDark,
    onContainerWhite,
    name,
  );
  const cap = name[0].toUpperCase() + name.slice(1);
  return {
    [name]: base,
    [`on${cap}`]: on,
    [`${name}Container`]: container,
    [`on${cap}Container`]: onContainer,
  };
};

/** The primary, secondary, tertiary and error palettes: neon ones when the tone map asks, else the scheme's own. */
export const palettesFor = (options, base, tertiaryPalette) => ({
  primaryPalette: options.neon
    ? neonPalette(options.source)
    : base.primaryPalette,
  secondaryPalette: options.neon
    ? neonPalette(options.secondary)
    : base.secondaryPalette,
  tertiaryPalette,
  ...(options.neon ? { errorPalette: neonPalette(options.error) } : {}),
});

/** Every color role the options replace for one scheme, as `{ role: hex }`. */
export const overridesFor = (options, s) => {
  const seeds = [
    ["primary", options.source],
    ["secondary", options.secondary],
    ["tertiary", options.tertiary],
    ["error", options.error],
  ];
  const roles = options.neon
    ? Object.assign(
        {},
        ...seeds.map(([name, seed]) =>
          roleOverrides(name, seed, s.isDark, options.onContainer === "white"),
        ),
      )
    : {};
  if (options.neutral) {
    const palettes = { n: s.neutralPalette, nv: s.neutralVariantPalette };
    Object.entries(NEUTRAL_TONES[s.isDark ? "dark" : "light"]).forEach(
      ([role, [palette, tone]]) => {
        roles[role] = toneHex(palettes[palette], tone);
      },
    );
  }
  return roles;
};

/** Chroma of the neutral and neutral-variant palettes: the option's, else the generator's `fallback`. */
export const neutralChroma = (options, fallback) =>
  options.neutral
    ? {
        neutral: options.neutral.chroma,
        variant: options.neutral.chroma + NEUTRAL_VARIANT_EXTRA_CHROMA,
      }
    : { neutral: fallback, variant: fallback };

/**
 * Accents that also get a `--brand-<name>-inverse`: the family's role color
 * from the opposite scheme. A toast sits on `inverse-surface`, so its stripe
 * wants the color that reads on the other scheme's surface (the vivid seed in
 * Light, the deeper tone in Dark). Green needs none: its container already is that.
 * Keep in step with the `--color-warning-inverse` -> `orange-inverse` row of STATUS_ALIASES.
 */
const INVERSE_ACCENTS = new Set(["orange"]);

/** The `--brand-*` properties of one scheme as `[property, value]` pairs: every accent family plus its vivid pair. */
export const accentPairs = (options, isDark) =>
  options.accents.flatMap(([name, seed]) => {
    const { base, on, container, onContainer } = neonFamily(
      seed,
      isDark,
      options.onContainer === "white",
      name,
    );
    const inverse = INVERSE_ACCENTS.has(name)
      ? [[`--brand-${name}-inverse`, neonFamily(seed, !isDark).base]]
      : [];
    return [
      [`--brand-${name}`, base],
      [`--brand-on-${name}`, on],
      [`--brand-${name}-container`, container],
      [`--brand-on-${name}-container`, onContainer],
      [`--brand-${name}-vivid`, seed.toLowerCase()],
      [`--brand-on-${name}-vivid`, BLACK],
      ...inverse,
    ];
  });

/** The `--brand-*` declarations for one scheme: every accent family plus its vivid pair. */
export const accentDecls = (options, isDark, indent) =>
  accentPairs(options, isDark).map(
    ([property, value]) => `${indent}${property}: ${value};`,
  );

/** Status alias -> the accent token it points at; written only when that accent exists. */
const STATUS_ALIASES = [
  ["--color-success", "on-green", "green"],
  ["--color-success-surface", "green", "green"],
  ["--color-success-inverse", "green-container", "green"],
  ["--color-warning", "on-orange", "orange"],
  ["--color-warning-surface", "orange", "orange"],
  ["--color-warning-inverse", "orange-inverse", "orange"],
];

/**
 * A brand sheet keeps its error toast stripe at `error-container`: the default
 * sheet it follows now gives `--color-error-inverse` a value of its own.
 */
const ERROR_STRIPE_ALIAS =
  "  --color-error-inverse: var(--md-sys-color-error-container);";

/**
 * The status colors a brand's accents replace, as `[property, value]` pairs of one scheme with the value the alias
 * points at, resolved: `--color-success` is the green accent's on-color, and so on. Only the aliases whose accent exists.
 */
export const statusAliasPairs = (options, isDark) => {
  const accents = new Map(accentPairs(options, isDark));
  return STATUS_ALIASES.filter(([, source]) =>
    accents.has(`--brand-${source}`),
  ).map(([property, source]) => [property, accents.get(`--brand-${source}`)]);
};

/** Mode-independent brand tokens: the rainbow gradient, the status aliases and the error stripe alias. */
export const brandShared = (options, num) => {
  const names = new Set(options.accents.map(([name]) => name));
  const last = options.accents.length - 1;
  const stops = options.accents.map(
    ([name], index) =>
      `var(--brand-${name}-vivid) ${num((index / last) * 100)}%`,
  );
  const status = STATUS_ALIASES.filter(([, , accent]) => names.has(accent));
  return [
    ...(options.accents.length > 1
      ? [`  --brand-rainbow: linear-gradient(90deg, ${stops.join(", ")});`]
      : []),
    ...status.map(
      ([property, source]) => `  ${property}: var(--brand-${source});`,
    ),
    ERROR_STRIPE_ALIAS,
  ];
};

/** Font option -> the `next/font` variable it is read from, e.g. "Bricolage Grotesque" -> `--font-bricolage-grotesque`. */
export const fontStack = (name) =>
  `var(--font-${name.toLowerCase().replace(/\s+/g, "-")}), system-ui, sans-serif`;

/** Weight a type role gets once the weight options are applied; `base` when none apply. */
export const typeWeight = (options, name, base) => {
  const isHeading = isHeadingRole(name);
  let weight = base;
  if (isHeading && options.headingWeight) {
    weight = options.headingWeight;
  } else if (!isHeading && base === MD3_MEDIUM_WEIGHT && options.mediumWeight) {
    weight = options.mediumWeight;
  }
  return weight;
};

/** The options that name a file the generator writes. */
const OUT_KEYS = new Set(["BRAND_OUT", "BRAND_NATIVE_OUT"]);

/**
 * The opt-in options that were set, as the `KEY=value` words of the regenerate
 * command in the sheet's banner. `BRAND_COLORS_ONLY`, `BRAND_OUT` and `BRAND_NATIVE_OUT` are
 * included as passed: without them the printed command would write the shared
 * `tokens.scss` instead of the app's sheet.
 */
export const optionWords = (env) => {
  // An absolute BRAND_OUT would commit this machine's path; print it relative
  // to the directory a relative one resolves against. A relative one prints as passed.
  const printable = (key, values) =>
    OUT_KEYS.has(key) && isAbsolute(values[key])
      ? relative(values.INIT_CWD || process.cwd(), values[key])
      : values[key];
  const quote = (value) => (/\s/.test(value) ? JSON.stringify(value) : value);
  return [
    "BRAND_TONE_MAP",
    "BRAND_SECONDARY",
    "BRAND_ERROR",
    "BRAND_ON_CONTAINER",
    "BRAND_NEUTRAL",
    "BRAND_NEUTRAL_CHROMA",
    "BRAND_ACCENTS",
    "BRAND_HEADING_FONT",
    "BRAND_BODY_FONT",
    "BRAND_HEADING_WEIGHT",
    "BRAND_MEDIUM_WEIGHT",
    "BRAND_AUTH_FIELD_OUTLINE",
    "BRAND_COLORS_ONLY",
    "BRAND_ID",
    "BRAND_OUT",
    "BRAND_NATIVE_OUT",
  ]
    .filter((key) => env[key])
    .map((key) => ` ${key}=${quote(printable(key, env))}`);
};
