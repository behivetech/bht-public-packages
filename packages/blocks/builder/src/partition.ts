import {
  explainA11y,
  explainVars,
  MEDIA_KEYS,
  RESERVED_KEYS,
  SCOPE_KEYS,
  UNIVERSAL_STYLE_KEYS,
  WEB_ONLY_KEYS,
  type Scope as CoreScope,
} from "@behivetech/blocks.core/build";
import { failAt, within, type Where } from "./build-error.js";

/** A node of a definition as it arrives at run time: nothing is trusted, the types cannot see plain JavaScript. */
export type Node = Readonly<Record<string, unknown>>;

/** What a definition node holds, with its keys sorted into the groups of contract 3.1. */
export interface Parts {
  readonly style: ReadonlyArray<readonly [string, unknown]>;
  readonly children: Node;
  readonly variants: Node;
  readonly states: Node;
  readonly nth: Node;
  readonly media: Node;
  /** The `pseudo` entries of the node (contract 984, 3.1). */
  readonly pseudo: Node;
  /** The `inside` list as written; `scope-rules.ts` reads each entry (contract 984, 3.7). */
  readonly inside: unknown;
  /** The `unless` of a state entry (contract 984, 3.3). */
  readonly unless: Node;
  readonly web: Node;
  /** The `native` hatch (contract 4.6): the web builder ignores it, the native builder reads it. */
  readonly native: Node;
  /** The run-time custom properties the node declares (root and child only). */
  readonly vars: Node;
  /** The fixed accessibility (contract 7.1): no style comes of it, the native structure and the checks read it. */
  readonly a11y: Node;
}

/** The scopes of contract 3.2: what may nest in what. `entry` is an `nth` entry of a `media` entry, `nthEntry` one of the root, a variant or a child (it nests children). */
export type Scope = CoreScope;

/**
 * The reserved keys each scope may carry, and the lists of web-only properties come from
 * `@behivetech/blocks.core`: the one table `defineBlock` checks against, so the two cannot drift.
 * `a11y` is checked here and read by the native structure and the accessibility checks (#570).
 */
const ALLOWED = SCOPE_KEYS;

/** The scopes that are an entry of a group, not a node of the tree. */
const ENTRY_SCOPES: readonly Scope[] = [
  "entry",
  "nthEntry",
  "state",
  "childState",
  "stateChild",
  "pseudo",
  "media",
];

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Why `key` does not belong in `scope`, or `undefined` when it does. */
const explain = (scope: Scope, key: string): string | undefined => {
  let reason: string | undefined;

  if (
    ALLOWED[scope].includes(key) ||
    UNIVERSAL_STYLE_KEYS.includes(key as never)
  ) {
    reason = undefined;
  } else if (RESERVED_KEYS.includes(key)) {
    const entry = ENTRY_SCOPES.includes(scope);

    reason = `${entry ? "an entry" : `a ${scope}`} cannot have "${key}"${entry ? ` (${scope === "media" ? "it holds style properties, web, and the named keys pseudo, states and nth" : scope === "entry" ? "it holds style properties only" : scope === "nthEntry" ? "it holds style properties and children" : "see the keys a state, a pseudo-element or a media entry takes"})` : ""}`;
  } else if (WEB_ONLY_KEYS.includes(key)) {
    reason = `"${key}" is web-only: write it in web`;
  } else {
    reason = `"${key}" is not a style property`;
  }

  return reason;
};

/** A map-valued key of `node` (`children`, `states`, ...), or empty; anything but an object is an error. */
const mapOf = (node: Node, key: string, where: Where): Node => {
  const value = node[key];

  if (value !== undefined && !isNode(value)) {
    throw failAt(within(where, key), "must be an object");
  }

  return value ?? {};
};

/**
 * Sorts the keys of `node` into style properties and the reserved groups, and refuses every key that does
 * not belong in `scope` (contract 3.2): the build repeats the checks of `defineBlock` and `types.ts` for a
 * definition that got past them.
 *
 * @throws BuildError naming the file and the key.
 */
export const partition = (scope: Scope, node: unknown, where: Where): Parts => {
  if (!isNode(node)) {
    throw failAt(where, "must be an object");
  }
  const style: Array<readonly [string, unknown]> = [];

  for (const [key, value] of Object.entries(node)) {
    const reason = explain(scope, key);

    if (reason) {
      throw failAt(within(where, key), reason);
    }
    if (UNIVERSAL_STYLE_KEYS.includes(key as never)) {
      style.push([key, value]);
    }
  }

  const media = mapOf(node, "media", where);

  for (const key of Object.keys(media)) {
    if (!MEDIA_KEYS.includes(key)) {
      throw failAt(
        within(within(where, "media"), key),
        `is not one of ${MEDIA_KEYS.join(", ")}`,
      );
    }
  }

  const a11y = mapOf(node, "a11y", where);
  const a11yReason = explainA11y(scope, a11y);

  if (node.a11y !== undefined && a11yReason) {
    throw failAt(within(where, "a11y"), a11yReason);
  }
  const varsReason =
    node.vars === undefined ? undefined : explainVars(node.vars);

  if (varsReason) {
    throw failAt(within(where, "vars"), varsReason);
  }

  return {
    style,
    a11y,
    children: mapOf(node, "children", where),
    variants: mapOf(node, "variants", where),
    states: mapOf(node, "states", where),
    nth: mapOf(node, "nth", where),
    media,
    pseudo: mapOf(node, "pseudo", where),
    inside: node.inside,
    unless: mapOf(node, "unless", where),
    web: mapOf(node, "web", where),
    native: mapOf(node, "native", where),
    vars: mapOf(node, "vars", where),
  };
};
