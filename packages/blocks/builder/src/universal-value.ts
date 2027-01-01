import { isUnsafeCss, UNSAFE_CSS_REASON } from "@behivetech/blocks.core/build";
import { failAt, type Where } from "./build-error.js";
import { BOX_PROPERTIES, PROPERTY_SPECS, type Spec } from "./property-specs.js";
import { isToken, tokenVar } from "./token-value.js";
import { BORDER_STYLES } from "./constants.js";

const LENGTH_PATTERN = /^-?(\d+|\d*\.\d+)(px|rem|%)$/;
const COLOR_PATTERN =
  /^(#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|rgba|hsl|hsla)\([^;{}\r\n]+\)|transparent)$/i;

const ROTATE_PATTERN = /^-?(\d+|\d*\.\d+)deg$/;

/** The properties whose padding-like length may not be negative (CSS refuses it). */
const NO_NEGATIVE = /^padding/;
const WEIGHTS = [
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
  "normal",
  "bold",
];
const TRANSFORMS = ["translateX", "translateY", "scale", "rotate"];

/** The properties a length in px may be written for: borders, outlines and radii (the repo's px rule). */
const PX_PROPERTY = /^(border|outline)/;

/** The properties a percentage may be written for: sizes, offsets, margins, paddings and `flexBasis`. */
const PERCENT_PROPERTY =
  /^(top|right|bottom|left|inset|width|height|min|max|margin|padding|flexBasis)/;

/** A number written as CSS: zero has no unit. */
const px = (n: number): string => (n === 0 ? "0" : `${n}px`);

const isPx = (value: string | number): boolean =>
  typeof value === "number" ? value !== 0 : value.endsWith("px");

/** Why a length is refused, or `undefined` when it is fine for `key`. */
const lengthProblem = (
  key: string,
  value: string | number,
  auto: boolean,
): string | undefined => {
  let problem: string | undefined;

  if (typeof value === "number" && !Number.isFinite(value)) {
    problem = `${String(value)} is not a finite number`;
  } else if (key === "lineHeight" && typeof value === "number" && value !== 0) {
    problem = `a unitless line height is a multiplier on the web and pixels on native: write a rem string or a token (contract D11)`;
  } else if (
    NO_NEGATIVE.test(key) &&
    (typeof value === "number" ? value < 0 : value.startsWith("-"))
  ) {
    problem = `${JSON.stringify(value)} is negative: ${key} cannot be`;
  } else if (value === "auto") {
    problem = auto ? undefined : `"auto" is not valid for ${key}`;
  } else if (typeof value === "string" && !LENGTH_PATTERN.test(value)) {
    problem = `${JSON.stringify(value)} is not a universal length (use a number, "<n>px", "<n>rem", "<n>%" or a token; no em, vh, calc() or keywords: web-only values go in web)`;
  } else if (isPx(value) && !PX_PROPERTY.test(key)) {
    problem = `${JSON.stringify(value)} is a px length: ${key} takes rem (px is for borders, outlines, shadows and radii)`;
  } else if (
    typeof value === "string" &&
    value.endsWith("%") &&
    !PERCENT_PROPERTY.test(key)
  ) {
    problem = `a percentage is not valid for ${key}`;
  }

  return problem;
};

const lengthValue = (
  spec: Extract<Spec, { kind: "length" }>,
  key: string,
  value: unknown,
  where: Where,
): string => {
  let out: string;

  if (isToken(value)) {
    out = tokenVar(value, where);
  } else if (typeof value === "number" || typeof value === "string") {
    const problem = lengthProblem(key, value, spec.auto === true);

    if (problem) {
      throw failAt(where, problem);
    }
    out = typeof value === "number" ? px(value) : value;
  } else {
    throw failAt(where, "a length must be a number, a string or a token");
  }

  return out;
};

const colorValue = (value: unknown, where: Where): string => {
  let out: string;

  if (isToken(value)) {
    out = tokenVar(value, where);
  } else if (typeof value === "string" && COLOR_PATTERN.test(value)) {
    out = value;
  } else {
    throw failAt(
      where,
      `${JSON.stringify(value)} is not a universal color (#hex, rgb(), rgba(), hsl(), hsla(), "transparent" or a token; no currentColor or color-mix(): write it in web)`,
    );
  }

  return out;
};

const numberValue = (value: unknown, where: Where): string => {
  let out: string;

  if (isToken(value)) {
    out = tokenVar(value, where);
  } else if (typeof value === "number" && Number.isFinite(value)) {
    out = String(value);
  } else {
    throw failAt(where, `${JSON.stringify(value)} is not a number or a token`);
  }

  return out;
};

const keywordValue = (
  words: readonly string[],
  value: unknown,
  where: Where,
): string => {
  if (typeof value !== "string" || !words.includes(value)) {
    throw failAt(
      where,
      `${JSON.stringify(value)} is not valid here (one of ${words.join(", ")}; anything else goes in web)`,
    );
  }

  return value;
};

const weightValue = (value: unknown, where: Where): string =>
  isToken(value) ? tokenVar(value, where) : keywordValue(WEIGHTS, value, where);

const letterSpacingValue = (value: unknown, where: Where): string => {
  let out: string;

  if (isToken(value)) {
    out = tokenVar(value, where);
  } else if (typeof value === "number" && Number.isFinite(value)) {
    out = px(value);
  } else if (
    typeof value === "string" &&
    /^-?(\d+|\d*\.\d+)(px|em)$/.test(value)
  ) {
    out = value;
  } else {
    throw failAt(
      where,
      `${JSON.stringify(value)} is not a letter spacing (a number, "<n>px", "<n>em" or a tracking token)`,
    );
  }

  return out;
};

const fontValue = (value: unknown, where: Where): string => {
  if (!isToken(value)) {
    throw failAt(
      where,
      "fontFamily takes a font token; a font name is web-only (write it in web)",
    );
  }

  return tokenVar(value, where);
};

const shadowValue = (value: unknown, where: Where): string =>
  isToken(value)
    ? tokenVar(value, where)
    : keywordValue(["none"], value, where);

/** One step of a transform: exactly one of the four functions, with a number (translate, scale) or `<n>deg` (rotate). */
const transformStep = (step: unknown, where: Where): string => {
  const entries =
    typeof step === "object" && step !== null && !Array.isArray(step)
      ? Object.entries(step)
      : [];
  const [name, amount] = entries[0] ?? [];
  let out: string;

  if (entries.length !== 1 || !name || !TRANSFORMS.includes(name)) {
    throw failAt(
      where,
      `a transform step has exactly one of ${TRANSFORMS.join(", ")}`,
    );
  }
  if (name === "rotate") {
    if (typeof amount !== "string" || !ROTATE_PATTERN.test(amount)) {
      throw failAt(
        where,
        `rotate takes "<n>deg", not ${JSON.stringify(amount)}`,
      );
    }
    out = `rotate(${amount})`;
  } else if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw failAt(
      where,
      `${name} takes a finite number, not ${JSON.stringify(amount)}`,
    );
  } else {
    out = `${name}(${name === "scale" ? String(amount) : px(amount)})`;
  }

  return out;
};

const transformValue = (value: unknown, where: Where): string => {
  if (!Array.isArray(value)) {
    throw failAt(
      where,
      "transform is an array of translateX, translateY, scale and rotate",
    );
  }

  if (value.length === 0) {
    throw failAt(
      where,
      "transform is empty: write at least one step, or leave it out",
    );
  }

  return value.map((step) => transformStep(step, where)).join(" ");
};

const borderValue = (key: string, value: unknown, where: Where): string => {
  if (!Array.isArray(value) || value.length !== 3) {
    throw failAt(where, "a border is [width, style, color]");
  }
  const [width, style, color] = value as unknown[];

  return [
    lengthValue({ kind: "length" }, key, width, where),
    keywordValue(BORDER_STYLES, style, where),
    colorValue(color, where),
  ].join(" ");
};

/** Reads one value of a spec, not an array. */
const single = (
  spec: Spec,
  key: string,
  value: unknown,
  where: Where,
): string => {
  const readers: Record<Spec["kind"], () => string> = {
    length: () =>
      lengthValue(spec as Extract<Spec, { kind: "length" }>, key, value, where),
    color: () => colorValue(value, where),
    number: () => numberValue(value, where),
    keyword: () =>
      keywordValue(
        (spec as Extract<Spec, { kind: "keyword" }>).words,
        value,
        where,
      ),
    weight: () => weightValue(value, where),
    letterSpacing: () => letterSpacingValue(value, where),
    font: () => fontValue(value, where),
    shadow: () => shadowValue(value, where),
    transform: () => transformValue(value, where),
    border: () => borderValue(key, value, where),
  };

  return readers[spec.kind]();
};

/** Whether a string anywhere in `value` (a tuple, a box, a transform step) holds a character that ends a declaration. */
const hasUnsafeText = (value: unknown): boolean => {
  let unsafe = false;

  if (typeof value === "string") {
    unsafe = isUnsafeCss(value);
  } else if (Array.isArray(value)) {
    unsafe = value.some(hasUnsafeText);
  } else if (typeof value === "object" && value !== null && !isToken(value)) {
    unsafe = Object.values(value).some(hasUnsafeText);
  }

  return unsafe;
};

/**
 * One universal property as CSS (contract 4.1 to 4.3): the value validated for the property, a token
 * written as its `var()`, a box of one to four values joined in CSS order.
 *
 * @throws BuildError naming the file and the key when the value is not valid for the property.
 */
export const universalValue = (
  key: string,
  value: unknown,
  where: Where,
): string => {
  const spec = Object.hasOwn(PROPERTY_SPECS, key)
    ? PROPERTY_SPECS[key]
    : undefined;
  const maxBox = Object.hasOwn(BOX_PROPERTIES, key)
    ? BOX_PROPERTIES[key]
    : undefined;
  let out: string;

  if (!spec) {
    throw failAt(where, `"${key}" is not a style property`);
  }
  if (hasUnsafeText(value)) {
    throw failAt(where, UNSAFE_CSS_REASON);
  }
  if (
    Array.isArray(value) &&
    spec.kind !== "transform" &&
    spec.kind !== "border"
  ) {
    if (!maxBox || value.length < 1 || value.length > maxBox) {
      throw failAt(
        where,
        `${key} takes ${maxBox ? `one to ${maxBox} values` : "one value"}, not an array of ${value.length}`,
      );
    }
    out = value.map((item) => single(spec, key, item, where)).join(" ");
  } else {
    out = single(spec, key, value, where);
  }

  return out;
};
