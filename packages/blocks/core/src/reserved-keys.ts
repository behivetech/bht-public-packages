/*
 * The vocabulary of a definition that is not a style property (contract 563, sections 3 and 5): the reserved
 * keys, which scope may carry which, and the names `states`, `nth` and `media` accept. One table, read by
 * `defineBlock` here and by the builder (`@behivetech/blocks.builder`), so what the types and the run-time
 * check accept cannot drift from what the build writes. `block lint`, which `pnpm check:blocks` runs, imports the
 * reserved keys from this file too (`packages/blocks/builder/src/lint/definition.ts`), so it holds plain data and
 * functions Node can load without a build: no import, no enum.
 */

/** The reserved keys whose value is a set of named definitions (contract 3.1). */
export const NAMED_SET_KEYS: readonly string[] = [
  "children",
  "variants",
  "states",
  "nth",
  "media",
  "pseudo",
];

/** The reserved keys whose value is one object (contract 3.1). */
export const OBJECT_VALUED_KEYS: readonly string[] = [
  "a11y",
  "vars",
  "web",
  "native",
  "unless",
];

/** The one reserved key whose value is a list: `inside`, a node's own styles while an ancestor block has a variant (contract 984, 3.7). */
export const LIST_VALUED_KEYS: readonly string[] = ["inside"];

/** The reserved keys of a definition (contract 3.1); every other key is a style property. */
export const RESERVED_KEYS: readonly string[] = [
  ...NAMED_SET_KEYS,
  ...OBJECT_VALUED_KEYS,
  ...LIST_VALUED_KEYS,
];

/**
 * A scope of a definition (contract 3.2); `entry` is one entry of `nth` of a `media` entry or of the `native` hatch (style
 * properties only), `nthEntry` an entry of `nth` of the root, a variant or a child, which may also nest `children`, like a
 * state (contract 984, 3.5), `state` is
 * an entry of `states` of the root, a variant or a child, which may also nest `children` (the issue's decision: a state
 * may nest children, like a variant; the contract text says entries hold style properties only), and
 * `childState` an entry of a state nested in a state, or of the `states` of a `media` entry. A state of either kind holds style
 * properties, `pseudo`, `states`, `unless` and a `web` of declarations (contract 984, 3.2 to 3.4). `stateChild` is a child a state
 * nests (`states.hover.children.label`): style properties, `pseudo` and a `web` of declarations. `pseudo` is an entry of `pseudo`: style
 * properties and a `web` of declarations only. `media` is an entry of `media`: style properties, `web`
 * (declarations and `&` selector blocks, #578 and #580), so a web-only animation can stop under reduced motion, a
 * rule can print, and a breakpoint can say what the universal subset cannot, and the named keys `pseudo`, `states`
 * and `nth` of the node under that condition (contract 984, section 5).
 */
export type Scope =
  | "root"
  | "variant"
  | "child"
  | "entry"
  | "nthEntry"
  | "state"
  | "childState"
  | "stateChild"
  | "pseudo"
  | "media";

/** The reserved keys each scope may carry (contract 3.2). An entry holds style properties only. */
export const SCOPE_KEYS: Readonly<Record<Scope, readonly string[]>> = {
  root: [
    "children",
    "variants",
    "states",
    "nth",
    "media",
    "pseudo",
    "inside",
    "a11y",
    "vars",
    "web",
    "native",
  ],
  variant: [
    "children",
    "states",
    "nth",
    "media",
    "pseudo",
    "inside",
    "a11y",
    "web",
    "native",
  ],
  child: [
    "states",
    "nth",
    "media",
    "pseudo",
    "inside",
    "a11y",
    "vars",
    "web",
    "native",
  ],
  entry: [],
  nthEntry: ["children"],
  state: ["children", "pseudo", "states", "unless", "web"],
  childState: ["pseudo", "states", "unless", "web"],
  stateChild: ["pseudo", "web"],
  pseudo: ["web"],
  media: ["web", "pseudo", "states", "nth"],
};

/**
 * The names `states` accepts, in the order their rules are written (contract 984, 3.2): user interaction, and
 * the states of the node's own element. `hover`, `focusVisible` and `pressed` are the ones native knows by its
 * handlers; `disabled` and `invalid` follow the node's accessibility state; the rest are web only.
 */
export const STATE_KEYS: readonly string[] = [
  "hover",
  "focus",
  "focusVisible",
  "focusWithin",
  "focusVisibleWithin",
  "pressed",
  "disabled",
  "empty",
  "invalid",
  "delayedOpen",
  "open",
];

/**
 * The selector each state name writes (contract 984, 3.2), the one closed table the builder reads. `invalid` and
 * `delayedOpen` and `open` are attributes of the node's own element: `aria-invalid`, the `data-state` a library sets
 * and the `open` attribute of a `<details>` or a `<dialog>` that the browser sets.
 */
export const STATE_SELECTORS: Readonly<Record<string, string>> = {
  hover: ":hover",
  focus: ":focus",
  focusVisible: ":focus-visible",
  focusWithin: ":focus-within",
  focusVisibleWithin: ":has(:focus-visible)",
  pressed: ":active",
  disabled: ":disabled",
  empty: ":empty",
  invalid: "[aria-invalid=true]",
  delayedOpen: "[data-state=delayed-open]",
  open: "[open]",
};

/** The states a native node can be in: the three its handlers set and the two its accessibility state sets. The others are web only and ignored there. */
export const NATIVE_STATES: readonly string[] = [
  "hover",
  "focusVisible",
  "pressed",
  "disabled",
  "invalid",
];

/** The names the `native` hatch's `states` accepts: the three a handler sets (contract 563, 5.6). */
export const NATIVE_HATCH_STATE_KEYS: readonly string[] = [
  "hover",
  "focusVisible",
  "pressed",
];

/** The names `pseudo` accepts, in the order their rules are written (contract 984, 3.1). */
export const PSEUDO_KEYS: readonly string[] = [
  "before",
  "after",
  "placeholder",
  "selection",
  "backdrop",
  "detailsMarker",
];

/** The pseudo-element each `pseudo` name writes (contract 984, 3.1). */
export const PSEUDO_SELECTORS: Readonly<Record<string, string>> = {
  before: "::before",
  after: "::after",
  placeholder: "::placeholder",
  selection: "::selection",
  backdrop: "::backdrop",
  detailsMarker: "::-webkit-details-marker",
};

/** The names `nth` accepts besides the formulas: a fixed vocabulary of sibling positions (contract 5.5 and 984, 3.6). */
export const NTH_KEYS: readonly string[] = [
  "first",
  "last",
  "odd",
  "even",
  "notFirst",
  "notLast",
  "lastOfMany",
];

/** The selector each named `nth` key writes. */
export const NTH_SELECTORS: Readonly<Record<string, string>> = {
  first: ":first-child",
  last: ":last-child",
  odd: ":nth-child(odd)",
  even: ":nth-child(even)",
  notFirst: ":not(:first-child)",
  notLast: ":not(:last-child)",
  lastOfMany: ":last-child:not(:only-child)",
};

/** An `nth` formula key: `"3n"` or `"3n+2"` (contract 984, 3.6). */
export const NTH_FORMULA = /^[1-9]\d*n(\+[1-9]\d*)?$/;

/** Whether `name` is a key `nth` accepts: a named position or a formula. */
export const isNthName = (name: string): boolean =>
  NTH_KEYS.includes(name) || NTH_FORMULA.test(name);

/** The selector an `nth` key writes: the table's for a name, `:nth-child(3n + 2)` for a formula. */
export const nthSelector = (name: string): string =>
  Object.hasOwn(NTH_SELECTORS, name)
    ? (NTH_SELECTORS[name] as string)
    : `:nth-child(${name.replace("+", " + ")})`;

/**
 * The breakpoints `media` accepts, in rem as `packages/tokens/breakpoints.scss` has them (a test
 * compares), in the order their rules are written: smallest first, so a wider breakpoint wins over a narrower
 * one where both match, on the web (source order) and on native (the plan follows it).
 */
export const BREAKPOINTS_REM: Readonly<Record<string, number>> = {
  sm: 40,
  md: 48,
  lg: 64,
  xl: 80,
  xxl: 96,
};

/** The reduced-motion rule: `@media (prefers-reduced-motion: reduce)` on the web, the accessibility setting on native. */
export const REDUCED_MOTION = "reducedMotion";

/**
 * The max-width rules: `maxSm` is `@media (max-width: 40rem)`, the phone, written the way the sm breakpoint is
 * (its rem value is `BREAKPOINTS_REM.sm`). It is inclusive on the web. Native has no inclusive edge to read (the
 * window width it keeps is the breakpoint reached), so `maxSm` holds there while the window is narrower than sm.
 */
export const MAX_WIDTHS_REM: Readonly<Record<string, number>> = {
  maxSm: BREAKPOINTS_REM.sm as number,
};

/**
 * The query of each breakpoint name of `media`, in the order `MEDIA_KEYS` gives: `maxSm` is `(max-width: 40rem)`,
 * `sm` to `xxl` are `(min-width: <rem>rem)`. The builder writes `media` rules with them, and a `@container` block
 * names one in place of its condition (`containerPrelude`).
 */
export const BREAKPOINT_QUERIES: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    Object.entries(MAX_WIDTHS_REM).map(([name, rem]) => [
      name,
      `(max-width: ${rem}rem)`,
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(BREAKPOINTS_REM).map(([name, rem]) => [
      name,
      `(min-width: ${rem}rem)`,
    ]),
  ),
};

/** The print rule: `@media print` on the web; the web only, native has no print and ignores the entry. */
export const PRINT = "print";

/**
 * The names `media` accepts, in the order their rules are written: the max-width rules first (the narrowest), then
 * the breakpoints, smallest first, then reduced motion and print.
 */
export const MEDIA_KEYS: readonly string[] = [
  ...Object.keys(MAX_WIDTHS_REM),
  ...Object.keys(BREAKPOINTS_REM),
  REDUCED_MOTION,
  PRINT,
];

/**
 * The at-rules `web` accepts (contract 4.5): `@keyframes <name>` and `@page <name>` on the root only, and
 * `@container <name> (<condition>)` or `@container <name> <breakpoint>` on any node (#580), and `@media (<condition>)`
 * on any node (#866). Each is followed by a space and its prelude.
 */
export const WEB_AT_RULES = {
  keyframes: "@keyframes ",
  page: "@page ",
  container: "@container ",
  media: "@media ",
} as const;

/** A CSS identifier: what an `@page` name, a `@keyframes` name, a custom property and a block name must be (the builder reads this one pattern too). */
export const CSS_IDENTIFIER = /^-?[_a-zA-Z][_a-zA-Z0-9-]*$/;

/**
 * A custom property name without its leading dashes (`hero-banner-image`): what a `vars` entry and a `hook`
 * name. It is written into a stylesheet and a style attribute, so nothing else is allowed.
 */
export const CUSTOM_PROPERTY_NAME = /^[a-zA-Z][a-zA-Z0-9-]*$/;

/** The margin boxes an `@page` block may hold (CSS Paged Media). */
export const PAGE_MARGIN_BOXES: readonly string[] = [
  "@top-left-corner",
  "@top-left",
  "@top-center",
  "@top-right",
  "@top-right-corner",
  "@bottom-left-corner",
  "@bottom-left",
  "@bottom-center",
  "@bottom-right",
  "@bottom-right-corner",
  "@left-top",
  "@left-middle",
  "@left-bottom",
  "@right-top",
  "@right-middle",
  "@right-bottom",
];

/** The characters a media or container condition uses: letters, digits, plain spaces and `( ) : . , - / < > = + * %` (so `calc(40rem + 1px)` works). Nothing that escapes, quotes or ends a rule; a comment is refused through `CONDITION_COMMENT`. */
const CONDITION_CHARS = /^[a-zA-Z0-9_ ():.,\-/<>=+*%]+$/;

/** The sequences that open or close a CSS comment, which `/` and `*` could otherwise spell. */
const CONDITION_COMMENT = /\/\*|\*\//;

/**
 * Whether `condition` is a parenthesized media or container condition (`(min-width: 33rem) and (min-height: 46rem)`,
 * `(width <= 48rem)`) that is written into a stylesheet as it is: only the characters of `CONDITION_CHARS`, so no
 * brace, semicolon, backslash, comment or quote can end the rule early or leave it open, and balanced parentheses.
 *
 * @param condition The condition, trimmed, from its first `(` to its last `)`.
 * @returns Whether it may be written as given.
 */
export const isMediaCondition = (condition: string): boolean => {
  let depth = 0;
  let balanced = true;

  for (const char of condition) {
    depth += char === "(" ? 1 : 0;
    depth -= char === ")" ? 1 : 0;
    balanced = balanced && depth >= 0;
  }

  return (
    balanced &&
    depth === 0 &&
    condition.startsWith("(") &&
    condition.endsWith(")") &&
    CONDITION_CHARS.test(condition) &&
    !CONDITION_COMMENT.test(condition)
  );
};

/** A container name, then a parenthesized condition (`site-header (min-width: 64rem)`). */
const CONTAINER_WITH_CONDITION = /^[_a-zA-Z][_a-zA-Z0-9-]* +(\(.*\))$/;

/** A container name, then the name of a breakpoint of `media` (`site-header lg`). */
const CONTAINER_AT_BREAKPOINT = /^([_a-zA-Z][_a-zA-Z0-9-]*)\s+([a-zA-Z]+)$/;

/**
 * The prelude a `@container` block is written with in the CSS: as it is given (`site-header (min-width: 64rem)`,
 * see `isMediaCondition`), or with the name of a breakpoint in place of the condition (`site-header lg`), which
 * stands for that breakpoint's query (`site-header (min-width: 64rem)`), so a container query at a breakpoint does
 * not write its width again.
 *
 * @param prelude What follows `@container ` in the key.
 * @returns The prelude to write, or `undefined` for one that is neither form.
 */
export const containerPrelude = (prelude: string): string | undefined => {
  const [, container, breakpoint = ""] =
    CONTAINER_AT_BREAKPOINT.exec(prelude) ?? [];
  let written: string | undefined;

  if (Object.hasOwn(BREAKPOINT_QUERIES, breakpoint)) {
    written = `${container} ${BREAKPOINT_QUERIES[breakpoint]}`;
  } else if (
    isMediaCondition(CONTAINER_WITH_CONDITION.exec(prelude)?.[1] ?? "")
  ) {
    written = prelude;
  }

  return written;
};

/** One rem in dp, which is how native reads a breakpoint (contract 5.6). */
export const REM_DP = 16;

/** Properties only the web can say (contract 4.4): written at the top of a node they are an error that points at `web`. */
export const WEB_ONLY_KEYS: readonly string[] = [
  "cursor",
  "userSelect",
  "whiteSpace",
  "textOverflow",
  "overflowX",
  "overflowY",
  "overflowWrap",
  "isolation",
  "content",
  "transition",
  "animation",
  "background",
  "font",
  "translate",
  "appearance",
  "visibility",
  "listStyle",
  "textDecoration",
  "objectFit",
  "resize",
];

/** Properties only native has (contract 4.6), written in the `native` hatch. */
export const NATIVE_ONLY_KEYS: readonly string[] = [
  "elevation",
  "shadowColor",
  "shadowOffset",
  "shadowOpacity",
  "shadowRadius",
  "includeFontPadding",
  "textAlignVertical",
];

/**
 * A key of `web`: a camelCase property, a `--custom` one, or a vendor-prefixed one (`WebkitLineClamp`, or
 * written as CSS, `-webkit-line-clamp`); never text that could end a declaration.
 */
export const WEB_KEY =
  /^(--[_a-zA-Z0-9-]+|[a-z][a-zA-Z0-9]*|(Webkit|Moz|Ms)[A-Z][a-zA-Z0-9]*|-(webkit|moz|ms)-[a-z][a-z0-9-]*)$/;
