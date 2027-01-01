/**
 * Reads and validates the brand options from the environment. Documented in
 * `options.md`; every option is `null` (or empty) when unset.
 */

const WEIGHT_PATTERN = /^[1-9]00$/;
const ACCENT_NAME_PATTERN = /^[a-z]+$/;
const HEX_PATTERN = /^#[0-9a-f]{6}$/i;
const BRAND_ID_PATTERN = /^[a-z][a-z0-9-]*$/;
/** The code points a value may not hold: C0 controls, DEL, and the Unicode line and paragraph separators. */
const isUnsafeChar = (char) => {
  const code = char.codePointAt(0);
  return code < 0x20 || code === 0x7f || code === 0x2028 || code === 0x2029;
};

/** A control character (a line break included), a Unicode line separator, or the end of a CSS comment. */
const isUnsafeValue = (value) =>
  [...value].some(isUnsafeChar) || value.includes("*/");

/**
 * Refuses a `BRAND_*` value that could end the comment its banner sits in: every value is printed in the regenerate command of a
 * generated file's banner. The error names the option, never the value.
 */
const assertSafeValues = (env) => {
  const unsafe = Object.keys(env).find(
    (key) => key.startsWith("BRAND_") && isUnsafeValue(env[key] ?? ""),
  );
  if (unsafe) {
    throw new Error(
      `${unsafe} holds a control character, a line break or "*/": options are one plain line.`,
    );
  }
};

const NATIVE_OUT_PATTERN = /\.(json|ts)$/;

/** `"305:18"` -> `{ hue: 305, chroma: 18 }`, or null when the option is unset. */
const parseNeutral = (raw) => {
  let neutral = null;
  if (raw) {
    const [hue, chroma] = raw.split(":").map(Number);
    if (!Number.isFinite(hue) || !Number.isFinite(chroma)) {
      throw new Error(
        `BRAND_NEUTRAL must be "hue:chroma", for example 305:18. Got "${raw}"`,
      );
    }
    neutral = { hue, chroma };
  }
  return neutral;
};

/** `"red:#FF355E,teal:#00F0FF"` -> `[["red", "#ff355e"], ["teal", "#00f0ff"]]`; empty when unset. */
const parseAccents = (raw) =>
  (raw ? raw.split(",") : []).map((pair) => {
    const [name, hex] = pair.split(":");
    if (!ACCENT_NAME_PATTERN.test(name ?? "") || !HEX_PATTERN.test(hex ?? "")) {
      throw new Error(
        `BRAND_ACCENTS entries are "name:#rrggbb". Got "${pair}"`,
      );
    }
    return [name, hex.toLowerCase()];
  });

/**
 * `BRAND_AUTH_FIELD_OUTLINE`: `"1"` turns the sign-in field outline role on, unset leaves it off.
 * Any other value is refused, and so is the option on the shared sheet, which no app's sign-in reads.
 */
const parseAuthFieldOutline = (raw, colorsOnly) => {
  if (raw && raw !== "1") {
    throw new Error(`BRAND_AUTH_FIELD_OUTLINE is 1 or unset. Got "${raw}"`);
  }
  if (raw && !colorsOnly) {
    throw new Error(
      "BRAND_AUTH_FIELD_OUTLINE needs BRAND_COLORS_ONLY=1: the role belongs to a brand's own sheet, not the shared tokens.scss.",
    );
  }
  return raw === "1";
};

/** A font weight: 100 to 900 in steps of 100, or null when the option is unset. */
const parseWeight = (key, raw) => {
  if (raw && !WEIGHT_PATTERN.test(raw)) {
    throw new Error(`${key} must be 100 to 900 in steps of 100. Got "${raw}"`);
  }
  return raw ? Number(raw) : null;
};

/**
 * Reads and validates the brand options from `env`. Throws on a combination that
 * would silently drop tokens or produce nonsense, rather than writing a sheet.
 *
 * @param env The environment, `process.env` in the generator.
 * @param seeds `{ source, tertiary, colorsOnly }`: the options the generator reads itself.
 */
export const readBrandOptions = (env, { source, tertiary, colorsOnly }) => {
  assertSafeValues(env);
  const toneMap = (env.BRAND_TONE_MAP || "").toLowerCase();
  const options = {
    source,
    tertiary,
    colorsOnly,
    toneMap,
    neon: toneMap === "neon",
    onContainer: (env.BRAND_ON_CONTAINER || "").toLowerCase(),
    secondary: env.BRAND_SECONDARY || null,
    error: env.BRAND_ERROR || null,
    neutral: parseNeutral(env.BRAND_NEUTRAL),
    accents: parseAccents(env.BRAND_ACCENTS),
    headingFont: env.BRAND_HEADING_FONT || null,
    bodyFont: env.BRAND_BODY_FONT || null,
    headingWeight: parseWeight(
      "BRAND_HEADING_WEIGHT",
      env.BRAND_HEADING_WEIGHT,
    ),
    mediumWeight: parseWeight("BRAND_MEDIUM_WEIGHT", env.BRAND_MEDIUM_WEIGHT),
    brandId: env.BRAND_ID || null,
    nativeOut: env.BRAND_NATIVE_OUT || null,
    authFieldOutline: parseAuthFieldOutline(
      env.BRAND_AUTH_FIELD_OUTLINE,
      colorsOnly,
    ),
  };
  if (options.brandId && !BRAND_ID_PATTERN.test(options.brandId)) {
    throw new Error(
      `BRAND_ID is a lower-case id such as "eventronaut". Got "${options.brandId}"`,
    );
  }
  if (options.brandId && !colorsOnly) {
    throw new Error(
      "BRAND_ID needs BRAND_COLORS_ONLY=1: the shared tokens.scss is the base for every brand and is never scoped.",
    );
  }
  if (toneMap && !options.neon) {
    throw new Error(`Unknown BRAND_TONE_MAP "${toneMap}". Only "neon" exists.`);
  }
  if (options.onContainer && options.onContainer !== "white") {
    throw new Error(
      `Unknown BRAND_ON_CONTAINER "${options.onContainer}". Only "white" exists.`,
    );
  }
  if (options.onContainer && !options.neon) {
    throw new Error(
      "BRAND_ON_CONTAINER only applies with BRAND_TONE_MAP=neon.",
    );
  }
  if (options.neon && !(options.secondary && tertiary && options.error)) {
    throw new Error(
      "BRAND_TONE_MAP=neon needs BRAND_SECONDARY, BRAND_TERTIARY and BRAND_ERROR.",
    );
  }
  if (!options.neon && (options.secondary || options.error)) {
    throw new Error(
      "BRAND_SECONDARY and BRAND_ERROR only apply with BRAND_TONE_MAP=neon.",
    );
  }
  if (options.accents.length && !colorsOnly) {
    throw new Error(
      "BRAND_ACCENTS needs BRAND_COLORS_ONLY=1: the accent tokens, the rainbow and the status aliases belong in an app's own sheet, not in the shared tokens.scss.",
    );
  }
  if (options.nativeOut && !colorsOnly) {
    throw new Error(
      "BRAND_NATIVE_OUT needs BRAND_COLORS_ONLY=1: the native colors module holds a brand's color roles and accents, never the shared system.",
    );
  }
  if (options.nativeOut && !NATIVE_OUT_PATTERN.test(options.nativeOut)) {
    throw new Error(
      `BRAND_NATIVE_OUT is a .json or .ts file. Got "${options.nativeOut}"`,
    );
  }
  return options;
};
