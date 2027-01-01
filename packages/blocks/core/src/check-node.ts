import {
  A11Y_NAMED_KEY,
  A11Y_RUNTIME_KEYS,
  A11Y_STATE_KEYS,
  A11Y_STRUCTURE_KEYS,
  ROLES,
} from "./a11y-keys.js";
import { BlockError } from "./block-error.js";
import {
  containerPrelude,
  CSS_IDENTIFIER,
  CUSTOM_PROPERTY_NAME,
  MEDIA_KEYS,
  PAGE_MARGIN_BOXES,
  NATIVE_HATCH_STATE_KEYS,
  NATIVE_ONLY_KEYS,
  NTH_KEYS,
  PSEUDO_KEYS,
  RESERVED_KEYS,
  SCOPE_KEYS,
  STATE_KEYS,
  WEB_AT_RULES,
  WEB_KEY,
  isMediaCondition,
  isNthName,
  WEB_ONLY_KEYS,
  type Scope,
} from "./reserved-keys.js";
import { isValidKey } from "./names.js";
import { findUnsafeWeb } from "./unsafe-web.js";
import { UNIVERSAL_STYLE_KEYS } from "./style-keys.js";

/** A plain list, searched only while a definition is validated: no top-level work at import. */
const STYLE_KEYS: readonly string[] = UNIVERSAL_STYLE_KEYS;

/** The groups of style entries a node may carry, with the names each accepts (`nth` also takes a formula). */
const ENTRY_GROUPS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["states", STATE_KEYS],
  ["nth", NTH_KEYS],
  ["media", MEDIA_KEYS],
  ["pseudo", PSEUDO_KEYS],
];

/** The scopes whose `web` holds declarations only: a state, a child a state nests, a pseudo-element and an `inside` entry (contract 984, 3.1 to 3.4 and 3.7). */
const PLAIN_WEB_SCOPES: readonly Scope[] = [
  "state",
  "childState",
  "stateChild",
  "pseudo",
];

/** The scopes that are an entry of a group, not a node of the tree: their messages say "an entry". */
const ENTRY_SCOPES: readonly Scope[] = [
  "entry",
  "nthEntry",
  "state",
  "childState",
  "stateChild",
  "pseudo",
  "media",
];

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** What an entry of each scope holds, for the message of a key it may not have. */
const ENTRY_HOLDS: Readonly<Partial<Record<Scope, string>>> = {
  entry: "it holds style properties only",
  nthEntry: "it holds style properties and children",
  media: "it holds style properties, web, pseudo, states and nth",
  pseudo: "it holds style properties only, and web declarations",
  state:
    "it holds style properties, children, pseudo, states, unless and web declarations",
  childState:
    "it holds style properties, pseudo, states, unless and web declarations",
  stateChild: "it holds style properties, pseudo and web declarations",
};

/** Why `key` is not allowed in `scope`, or `undefined` when it is. */
const explainKey = (scope: Scope, key: string): string | undefined => {
  let reason: string | undefined;
  const holdsEntry = ENTRY_SCOPES.includes(scope);
  const article = holdsEntry ? "an" : "a";

  if (STYLE_KEYS.includes(key)) {
    reason = undefined;
  } else if (SCOPE_KEYS[scope].includes(key)) {
    reason = undefined;
  } else if (RESERVED_KEYS.includes(key)) {
    reason = `${article} ${holdsEntry ? "entry" : scope} cannot have "${key}"${holdsEntry ? ` (${ENTRY_HOLDS[scope] ?? "it holds style properties only"})` : ""}`;
  } else if (WEB_ONLY_KEYS.includes(key)) {
    reason = `"${key}" is web-only: write it in web`;
  } else {
    reason = `"${key}" is not a style property`;
  }

  return reason;
};

/** Checks one node of the given scope; `checkNode` passes itself, which an entry is checked by. */
type CheckNode = (scope: Scope, path: string, node: unknown) => void;

const checkEntries = (
  path: string,
  group: string,
  names: readonly string[],
  entries: unknown,
  check: CheckNode,
  entryScope: Scope,
): void => {
  if (!isRecord(entries)) {
    throw new BlockError(`${path}.${group} must be an object`);
  }
  for (const [key, entry] of Object.entries(entries)) {
    if (!names.includes(key) && !(group === "nth" && isNthName(key))) {
      throw new BlockError(
        `${path}.${group}: "${key}" is not one of ${names.join(", ")}${group === "nth" ? ', or a formula such as "3n" or "3n+2"' : ""}`,
      );
    }
    check(entryScope, `${path}.${group}.${key}`, entry);
  }
};

/** The types of the values `a11y` keys take, by key, where the key is not a plain boolean. */
const A11Y_VALUES: Readonly<Record<string, (value: unknown) => boolean>> = {
  role: (value) => ROLES.includes(value as never),
  level: (value) => [1, 2, 3, 4, 5, 6].includes(value as number),
  orientation: (value) => ["horizontal", "vertical"].includes(value as string),
  live: (value) => ["off", "polite", "assertive"].includes(value as string),
  valueMin: (value) => typeof value === "number",
  valueMax: (value) => typeof value === "number",
  checked: (value) => typeof value === "boolean" || value === "mixed",
  pressed: (value) => typeof value === "boolean" || value === "mixed",
};

/** Why `value` is not what `key` of `a11y` takes, or `undefined` when it is (a state is a boolean, the others see `A11Y_VALUES`). */
const explainA11yValue = (key: string, value: unknown): string | undefined =>
  (A11Y_VALUES[key] ?? ((given) => typeof given === "boolean"))(value)
    ? undefined
    : `${JSON.stringify(value)} is not a value of "${key}"`;

/**
 * Why the `a11y` of a node of `scope` is not valid, or `undefined` when it is (contract 7.1): the root and a
 * child take the state keys and the structural ones, a variant the state keys only (D14: a variant never
 * changes a role). The runtime keys (`label`, `labelledBy`, `hint`, ...) are text and ids that the user-facing
 * text rules keep out of a definition: they go to `useBlock` or `childProps`. The builder asks the same
 * question of a definition at build time.
 */
export const explainA11y = (
  scope: Scope,
  a11y: unknown,
): string | undefined => {
  const allowed: readonly string[] =
    scope === "variant"
      ? A11Y_STATE_KEYS
      : [...A11Y_STATE_KEYS, ...A11Y_STRUCTURE_KEYS];
  let reason: string | undefined;

  if (!isRecord(a11y)) {
    reason = "must be an object";
  }
  for (const [key, value] of Object.entries(isRecord(a11y) ? a11y : {})) {
    if (reason === undefined) {
      if (A11Y_RUNTIME_KEYS.includes(key as never)) {
        reason = `"${key}" is a runtime value: text and ids are not written in a definition, pass it to useBlock or childProps`;
      } else if (key === A11Y_NAMED_KEY) {
        reason = `"${key}" is the renderer's word that its element is named where it is rendered: pass it to useBlock or childProps`;
      } else if (!allowed.includes(key)) {
        reason = `"${key}" is not allowed${scope === "variant" ? " in a variant (it holds state keys only)" : ""}`;
      } else {
        reason = explainA11yValue(key, value);
      }
    }
  }

  return reason;
};

/**
 * Why the `vars` of a node is not valid, or `undefined` when it is: an object from a camelCase name (what
 * `useBlock` and `childProps` take) to the custom property it sets, written without its dashes. The builder asks
 * the same question at build time.
 */
export const explainVars = (vars: unknown): string | undefined => {
  let reason: string | undefined;

  if (!isRecord(vars)) {
    reason = "must be an object from a name to a custom property name";
  }
  for (const [name, property] of Object.entries(isRecord(vars) ? vars : {})) {
    if (reason === undefined) {
      if (!isValidKey(name)) {
        reason = `"${name}" is not a valid name (camelCase, starting with a lower-case letter, no two capitals in a row)`;
      } else if (
        typeof property !== "string" ||
        !CUSTOM_PROPERTY_NAME.test(property)
      ) {
        reason = `"${name}" must name a custom property without its dashes, such as "hero-banner-image" (letters, digits and dashes, starting with a letter)`;
      }
    }
  }

  return reason;
};

/** The named keys a `@container` or `@media` block of `web` holds beside its declarations (contract 984, section 5). */
const AT_RULE_NAMED_KEYS: readonly string[] = ["pseudo", "states", "nth"];

/** Whether one entry of a `@container`, `@media` or `@page` block is not allowed: a margin box (page), an `&` block or a named key (container, media) or a property name. */
const isBadAtEntry = (page: boolean, name: string, inner: unknown): boolean => {
  let bad: boolean;

  if (!page && AT_RULE_NAMED_KEYS.includes(name)) {
    bad = !isRecord(inner);
  } else if (name.startsWith("@")) {
    bad = !page || !PAGE_MARGIN_BOXES.includes(name) || !isRecord(inner);
  } else if (name.startsWith("&")) {
    bad = page || !isRecord(inner);
  } else {
    bad = !WEB_KEY.test(name);
  }

  return bad;
};

/** Why the value of a `@container`, `@media` or `@page` block is refused: declarations (and `&` blocks in a container or media block, margin boxes in a page) only. */
const explainAtBlock = (
  key: string,
  prefix: string,
  value: Record<string, unknown>,
): string | undefined => {
  const page = prefix === WEB_AT_RULES.page;
  const prelude = key.slice(prefix.length);
  let reason: string | undefined;

  if (page && !CSS_IDENTIFIER.test(prelude)) {
    reason = `"${key}" needs a page name that is an identifier (@page <name>)`;
  } else if (
    prefix === WEB_AT_RULES.container &&
    containerPrelude(prelude) === undefined
  ) {
    reason = `"${key}" needs a container name and a condition in parentheses, or a breakpoint (@container <name> (<condition>), @container <name> lg)`;
  } else if (
    prefix === WEB_AT_RULES.media &&
    !isMediaCondition(prelude.trim())
  ) {
    reason = `"${key}" needs a condition in parentheses (@media (<condition>))`;
  } else {
    const bad = Object.entries(value).find(([name, inner]) =>
      isBadAtEntry(page, name, inner),
    );

    if (bad) {
      reason = `"${key}": "${bad[0]}" is not valid here (${page ? "declarations and margin boxes such as @top-left" : "declarations, & selector blocks and the named keys pseudo, states and nth"})`;
    }
  }

  return reason;
};

/** Why an at-rule key of `web` is refused, or `undefined`: only `@keyframes` and `@page` (root), `@container` and `@media` (any node) are valid. */
const explainAtRule = (
  scope: Scope,
  key: string,
  value: unknown,
): string | undefined => {
  const prefix = Object.values(WEB_AT_RULES).find((at) => key.startsWith(at));
  const rootOnly =
    prefix === WEB_AT_RULES.keyframes || prefix === WEB_AT_RULES.page;
  let reason: string | undefined;

  if (scope === "media") {
    reason = `"${key}" is not valid in an entry of media: it holds declarations and "&" selector blocks`;
  } else if (!prefix || key.length === prefix.length) {
    reason = `only these blocks are valid in web: "@keyframes <name>", "@page <name>", "@container <name> (<condition>)", "@container <name> <breakpoint>" and "@media (<condition>)", not "${key}"`;
  } else if (!isRecord(value)) {
    reason = `"${key}" must be an object`;
  } else if (rootOnly && scope !== "root") {
    reason = `${prefix.trim()} is valid in the root's web only`;
  } else if (prefix !== WEB_AT_RULES.keyframes) {
    reason = explainAtBlock(key, prefix, value);
  }

  return reason;
};

/** The `web` hatch: declarations, `&` selector blocks (`defineBlock` accepts them in any file, because the engine-HTML files need them; `block lint` refuses them outside the `reachingSelectors` list), and the at-rules (`@keyframes`, `@page` on the root, `@container`, `@media`). A plain scope holds declarations only. */
const checkWeb = (scope: Scope, path: string, web: unknown): void => {
  if (!isRecord(web)) {
    throw new BlockError(`${path}.web must be an object`);
  }
  const plain = PLAIN_WEB_SCOPES.includes(scope);

  for (const [key, value] of Object.entries(web)) {
    if (plain && (key.startsWith("@") || key.startsWith("&"))) {
      throw new BlockError(
        `${path}.web: "${key}" is not valid here: this web holds declarations only`,
      );
    } else if (key.startsWith("@")) {
      const reason = explainAtRule(scope, key, value);

      if (reason) {
        throw new BlockError(`${path}.web: ${reason}`);
      }
    } else if (key.startsWith("&")) {
      if (!isRecord(value)) {
        throw new BlockError(
          `${path}.web: "${key}" must be an object of declarations`,
        );
      }
    } else if (!WEB_KEY.test(key)) {
      throw new BlockError(
        `${path}.web: "${key}" is not a property name (a selector block starts with &)`,
      );
    }
  }
  const unsafe = findUnsafeWeb(web, `${path}.web`);

  if (unsafe) {
    throw new BlockError(unsafe);
  }
};

/** The named keys of the `@container` and `@media` blocks of `web` (contract 984, section 5), checked as a media entry holds them: the names, the entries and what each nests. */
const checkAtRuleNamedKeys = (
  path: string,
  web: unknown,
  check: CheckNode,
): void => {
  for (const [key, value] of Object.entries(isRecord(web) ? web : {})) {
    if (
      isRecord(value) &&
      (key.startsWith(WEB_AT_RULES.container) ||
        key.startsWith(WEB_AT_RULES.media))
    ) {
      check(
        "media",
        `${path}.web.${key}`,
        Object.fromEntries(
          Object.entries(value).filter(([name]) =>
            AT_RULE_NAMED_KEYS.includes(name),
          ),
        ),
      );
    }
  }
};

/**
 * Why the `unless` of a state is not valid, or `undefined` when it is (contract 984, 3.3): an object of `states`
 * (names of `states`) and `variants` (names of variants of the block), each a list of at least one, and at least one of the two.
 */
export const explainUnless = (unless: unknown): string | undefined => {
  let reason: string | undefined;

  if (!isRecord(unless)) {
    reason = "must be an object: { states: [...], variants: [...] }";
  }
  const given = isRecord(unless) ? Object.entries(unless) : [];

  if (reason === undefined && given.length === 0) {
    reason = "must name at least one state or variant";
  }
  for (const [key, list] of given) {
    if (reason === undefined) {
      if (key !== "states" && key !== "variants") {
        reason = `"${key}" is not one of states, variants`;
      } else if (
        !Array.isArray(list) ||
        list.length === 0 ||
        list.some((name) => typeof name !== "string")
      ) {
        reason = `"${key}" must be a list of at least one name`;
      } else {
        const bad = (list as string[]).find((name) =>
          key === "states" ? !STATE_KEYS.includes(name) : !isValidKey(name),
        );

        if (bad !== undefined) {
          reason =
            key === "states"
              ? `"${bad}" is not one of ${STATE_KEYS.join(", ")}`
              : `"${bad}" is not a valid variant name`;
        }
      }
    }
  }

  return reason;
};

/** The variants of a block-like value (`{ name, definition }`), or `undefined` when it is not one. */
const variantsOfBlock = (block: unknown): string[] | undefined =>
  isRecord(block) &&
  typeof block.name === "string" &&
  CSS_IDENTIFIER.test(block.name) &&
  isRecord(block.definition)
    ? Object.keys(
        isRecord(block.definition.variants) ? block.definition.variants : {},
      )
    : undefined;

/**
 * Checks the `inside` list of a node (contract 984, 3.7): each entry names the other block (`block`, a block made
 * by `defineBlock`) and one of its variants (`variant`), and holds style properties and a `web` of declarations,
 * nothing nested.
 */
const checkInside = (path: string, inside: unknown): void => {
  if (!Array.isArray(inside)) {
    throw new BlockError(`${path}.inside must be a list of entries`);
  }
  inside.forEach((entry: unknown, index) => {
    const at = `${path}.inside[${index}]`;

    if (!isRecord(entry)) {
      throw new BlockError(`${at} must be an object`);
    }
    const variants = variantsOfBlock(entry.block);

    if (variants === undefined) {
      throw new BlockError(
        `${at}: "block" must be a block made by defineBlock, imported from its .block.ts file`,
      );
    }
    if (
      typeof entry.variant !== "string" ||
      !isValidKey(entry.variant) ||
      !variants.includes(entry.variant)
    ) {
      throw new BlockError(
        `${at}: "variant" ${JSON.stringify(entry.variant)} is not a variant of ${(entry.block as { name: string }).name} (it has ${variants.length ? variants.join(", ") : "none"})`,
      );
    }
    for (const key of Object.keys(entry)) {
      if (
        !["block", "variant", "web"].includes(key) &&
        !STYLE_KEYS.includes(key)
      ) {
        throw new BlockError(
          `${at}: ${RESERVED_KEYS.includes(key) ? `"${key}" is not valid in an inside entry (it holds style properties and web declarations, nothing nested)` : `"${key}" is not a style property`}`,
        );
      }
    }
    if (entry.web !== undefined) {
      checkWeb("pseudo", at, entry.web);
    }
  });
};

/** The `native` hatch: universal and native-only properties, `hitSlop` (root only) and native-only `states`. */
const checkNative = (
  scope: Scope,
  path: string,
  native: unknown,
  check: CheckNode,
): void => {
  if (!isRecord(native)) {
    throw new BlockError(`${path}.native must be an object`);
  }
  for (const key of Object.keys(native)) {
    if (key === "hitSlop" && scope !== "root") {
      throw new BlockError(
        `${path}.native: hitSlop is valid on the root only: it is a prop of the root element`,
      );
    }
    if (
      !["states", "hitSlop"].includes(key) &&
      !STYLE_KEYS.includes(key) &&
      !NATIVE_ONLY_KEYS.includes(key)
    ) {
      throw new BlockError(
        `${path}.native: "${key}" is not a native style property`,
      );
    }
  }
  if (native.states !== undefined) {
    checkEntries(
      `${path}.native`,
      "states",
      NATIVE_HATCH_STATE_KEYS,
      native.states,
      check,
      "entry",
    );
  }
};

/** The scope of the entries of `group` under a node of `scope`: a state or an `nth` entry of the root, a variant or a child may nest children, a state of anything else (a nested state, a media entry's) may not. */
const entryScopeOf = (group: string, scope: Scope): Scope => {
  const scopes: Readonly<Record<string, Scope>> = {
    nth:
      scope === "root" || scope === "variant" || scope === "child"
        ? "nthEntry"
        : "entry",
    media: "media",
    pseudo: "pseudo",
    states:
      scope === "root" || scope === "variant" || scope === "child"
        ? "state"
        : "childState",
  };

  return scopes[group] as Scope;
};

/**
 * Checks that `node` is an object whose keys all belong in `scope`, and that what it holds under `states`,
 * `nth`, `media`, `web` and `native` is well formed.
 *
 * @throws BlockError naming the path and the key.
 */
export const checkNode = (
  scope: Scope,
  path: string,
  node: unknown,
): Record<string, unknown> => {
  if (!isRecord(node)) {
    throw new BlockError(`${path} must be an object`);
  }

  for (const key of Object.keys(node)) {
    const reason = explainKey(scope, key);

    if (reason) {
      throw new BlockError(`${path}: ${reason}`);
    }
  }
  for (const [group, names] of ENTRY_GROUPS) {
    if (node[group] !== undefined) {
      checkEntries(
        path,
        group,
        names,
        node[group],
        checkNode,
        entryScopeOf(group, scope),
      );
    }
  }
  if (node.unless !== undefined) {
    const reason = explainUnless(node.unless);

    if (reason) {
      throw new BlockError(`${path}.unless: ${reason}`);
    }
  }
  if (node.inside !== undefined) {
    checkInside(path, node.inside);
  }
  if (node.a11y !== undefined) {
    const reason = explainA11y(scope, node.a11y);

    if (reason) {
      throw new BlockError(`${path}.a11y: ${reason}`);
    }
  }
  if (node.vars !== undefined) {
    const reason = explainVars(node.vars);

    if (reason) {
      throw new BlockError(`${path}.vars: ${reason}`);
    }
  }
  if (node.web !== undefined) {
    checkWeb(scope, path, node.web);
    checkAtRuleNamedKeys(path, node.web, checkNode);
  }
  if (node.native !== undefined) {
    checkNative(scope, path, node.native, checkNode);
  }

  return node;
};
