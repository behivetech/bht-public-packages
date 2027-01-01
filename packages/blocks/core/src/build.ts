/*
 * The build-time entry of `@behivetech/blocks.core`, the `./build` subpath: the tables of keys, roles and
 * breakpoints a definition is checked against, and the checks themselves, for a tool that reads a definition
 * at build time (`@behivetech/blocks.builder`, a lint rule, a converter). Nothing a renderer needs is here,
 * and nothing here is exported from `index.ts` or `native.ts`: a bundler keeps every export of a file it
 * loads, so an export of these from a run-time entry would put the tables in every page that renders a block.
 * The entry is bundled on its own (`tsup.config.ts`), so it shares no file with the run-time entries either.
 */
export {
  A11Y_NAMED_KEY,
  A11Y_RUNTIME_KEYS,
  A11Y_STATE_KEYS,
  A11Y_STRUCTURE_KEYS,
  ARIA_ATTRIBUTES,
  IMPLICIT_WEB_ROLES,
  INTERACTIVE_ROLES,
  LABEL_ROLES,
  NATIVE_UNSUPPORTED_KEYS,
  NATIVE_UNSUPPORTED_ROLES,
  ROLES,
  VARIANT_STATE_KEYS,
} from "./a11y-keys.js";
export { explainA11y, explainUnless, explainVars } from "./check-node.js";
export { isValidKey, toKebab } from "./names.js";
export {
  BREAKPOINT_QUERIES,
  BREAKPOINTS_REM,
  containerPrelude,
  CSS_IDENTIFIER,
  isMediaCondition,
  isNthName,
  PAGE_MARGIN_BOXES,
  MAX_WIDTHS_REM,
  MEDIA_KEYS,
  PRINT,
  NATIVE_HATCH_STATE_KEYS,
  NATIVE_ONLY_KEYS,
  NATIVE_STATES,
  NTH_FORMULA,
  NTH_KEYS,
  NTH_SELECTORS,
  nthSelector,
  PSEUDO_KEYS,
  PSEUDO_SELECTORS,
  REDUCED_MOTION,
  REM_DP,
  RESERVED_KEYS,
  SCOPE_KEYS,
  STATE_KEYS,
  STATE_SELECTORS,
  WEB_AT_RULES,
  WEB_KEY,
  WEB_ONLY_KEYS,
  type Scope,
} from "./reserved-keys.js";
export { UNIVERSAL_STYLE_KEYS } from "./style-keys.js";
export { isUnsafeCss, UNSAFE_CSS_REASON } from "./unsafe-css.js";
export { isUnsafeSelector, UNSAFE_SELECTOR_REASON } from "./unsafe-selector.js";
