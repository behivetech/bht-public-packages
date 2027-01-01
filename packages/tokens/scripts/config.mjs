/** The environment-driven settings of one generator run, read once. */
import {
  SchemeContent,
  SchemeExpressive,
  SchemeFidelity,
  SchemeTonalSpot,
  SchemeVibrant,
} from "@material/material-color-utilities";
import { readBrandOptions } from "./readOptions.mjs";

/** The `BRAND_SCHEME` values and the MD3 scheme class each selects. */
const SCHEMES = {
  content: SchemeContent,
  expressive: SchemeExpressive,
  fidelity: SchemeFidelity,
  tonalspot: SchemeTonalSpot,
  vibrant: SchemeVibrant,
};

/**
 * The brand color every other color is derived from.
 *
 * Overridable so one generator serves every app in the ecosystem rather than
 * hardcoding one brand:
 *
 *     BRAND_SOURCE=#54B956 pnpm --filter @behivetech/tokens tokens
 *
 * The default is BEhive purple (`$color-primary` in the portfolio's
 * `_colors.scss`), because this package is the *shared* base and an app that
 * states no brand should not inherit another product's.
 */
export const SOURCE = process.env.BRAND_SOURCE || "#2C1760";

/**
 * An optional explicit tertiary, pinned rather than derived.
 *
 * MD3's `secondary` is a *muted sibling* of primary from the same hue; a
 * genuinely contrasting accent is `tertiary`. Pin this only when the brand has
 * a real second color the algorithm would otherwise invent over — BEhive does
 * (`$color-secondary`, the green). Eventronaut does not: seeded from the helmet
 * green, `Content` derives a tertiary of `#00AFF4`, which is within a hair of
 * the blue that app already uses, so pinning would override a better answer
 * than the one being pinned.
 */
export const TERTIARY = process.env.BRAND_TERTIARY || null;

/**
 * Minimum chroma for a pinned tertiary. The scheme damps chroma toward its own
 * palette; without this floor a pinned accent desaturates toward the neutral
 * axis and stops reading as the brand color.
 */
export const TERTIARY_MIN_CHROMA = 36;

/**
 * Chroma for the neutral palettes.
 *
 * `content` and `fidelity` tie neutrals to the source hue, which tints every
 * surface with the brand color. At the chroma this scheme picks (7.81 /
 * 11.81 from a green source) that reads as a green cast on white. Zero gives
 * true grays — and a vivid accent reads *stronger* against neutral gray than
 * against a tint of itself, so this serves a vibrant palette rather than
 * muting it.
 */
export const NEUTRAL_CHROMA = Number(process.env.BRAND_NEUTRAL_CHROMA ?? 0);

// ---- Opt-in brand options (documented in options.md) -----------------------
// Parsed and validated in readOptions.mjs; each is null or empty when unset,
// which is what keeps a run without them identical to the output before they
// existed. `BRAND_OUT` is read in generateTokens.mjs, where the file is written.

/** Whether `BRAND_COLORS_ONLY=1` asks for the color roles alone. */
export const colorsOnly = process.env.BRAND_COLORS_ONLY === "1";
/** The validated opt-in brand options; each is null or empty when unset. */
export const OPTIONS = readBrandOptions(process.env, {
  source: SOURCE,
  tertiary: TERTIARY,
  colorsOnly,
});

/** The lower-cased `BRAND_SCHEME` name, `tonalspot` by default. */
export const SCHEME_NAME = (
  process.env.BRAND_SCHEME || "tonalspot"
).toLowerCase();
/** The MD3 scheme class `BRAND_SCHEME` selects; an unknown name throws. */
export const Scheme = SCHEMES[SCHEME_NAME];
if (!Scheme) {
  throw new Error(
    `Unknown BRAND_SCHEME "${SCHEME_NAME}". One of: ${Object.keys(SCHEMES).join(", ")}`,
  );
}
