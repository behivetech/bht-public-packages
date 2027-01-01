import { failAt, within, type Where } from "./build-error.js";
import {
  isNode,
  pieces,
  ROOT,
  type PlanRule,
  type Scope,
} from "./native-pieces.js";
import { contextOf, scopesOf } from "./native-scopes.js";
import { structureOf } from "./native-structure.js";
import {
  convertEntry,
  type Converted,
  type NativeContext,
  type Pair,
} from "./native-value.js";
import { partition } from "./partition.js";
import { BOX_SIDES, type ColorScheme } from "./constants.js";

export type { PlanRule, PlanWhen } from "./native-pieces.js";

/** One StyleSheet entry: its declarations for each scheme, which differ only when it reads a color token. */
export interface NativeEntry {
  readonly key: string;
  readonly light: Readonly<Record<string, unknown>>;
  readonly dark: Readonly<Record<string, unknown>>;
  readonly perScheme: boolean;
  /** The token each color property reads (`{ borderTopColor: "md-sys-color-outline-variant" }`); for a brand accent the names a brand is asked in turn (`["brand-red-vivid", "md-sys-color-primary"]`); absent when none does. A color written as a literal has no name. */
  readonly tokens?: Readonly<Record<string, string | readonly string[]>>;
}

/** What a block compiles to on native (contract 5.3): the entries, the plan per node and the structure. */
export interface NativeBlock {
  readonly structure: Readonly<Record<string, unknown>>;
  readonly entries: readonly NativeEntry[];
  readonly plan: {
    readonly root: readonly PlanRule[];
    readonly children: Readonly<Record<string, readonly PlanRule[]>>;
  };
}

/** The properties that reach a nested `Text`, which a child gets from the root through the `~text` twins (5.4). */
export const TEXT_PROPERTIES = [
  "color",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "letterSpacing",
  "lineHeight",
  "textAlign",
  "textDecorationLine",
  "textTransform",
];

/** A rule with the rank the web cascade would give its selector, and where the web writes it. */
interface Ranked extends PlanRule {
  readonly node: string;
  readonly rank: number;
  readonly order: number;
}

/** What `entriesOf` makes for a scope: the entries, the rules that apply them and the scope's text twin. */
interface Made {
  readonly entries: NativeEntry[];
  readonly rules: Ranked[];
  readonly twin?: NativeEntry;
}

const entryOf = (
  key: string,
  converted: { light: Converted; dark: Converted },
): NativeEntry => ({
  key,
  light: Object.fromEntries(converted.light.style),
  dark: Object.fromEntries(converted.dark.style),
  perScheme: converted.light.colors.size > 0,
  ...(converted.light.names.size > 0
    ? { tokens: Object.fromEntries(converted.light.names) }
    : {}),
});

/** The entry for `pairs` under `key`, or `undefined` when it has no declarations. */
const makeEntry = (
  key: string,
  parts: { pairs: readonly Pair[]; hatch: readonly Pair[] },
  contexts: Readonly<Record<ColorScheme, NativeContext>>,
  where: Where,
): NativeEntry | undefined => {
  const light = convertEntry(parts.pairs, parts.hatch, contexts.light, where);
  let entry: NativeEntry | undefined;

  if (light.style.size > 0) {
    const dark = convertEntry(parts.pairs, parts.hatch, contexts.dark, where);

    entry = entryOf(key, { light, dark });
  }

  return entry;
};

/** The text twin of an entry: only the properties a nested `Text` inherits (5.4). */
const twinOf = (entry: NativeEntry, key: string): NativeEntry | undefined => {
  const pick = (style: Readonly<Record<string, unknown>>) =>
    Object.fromEntries(
      Object.entries(style).filter(([property]) =>
        TEXT_PROPERTIES.includes(property),
      ),
    );
  const light = pick(entry.light);
  const reads = Object.keys(light).some(
    (property) =>
      JSON.stringify(light[property]) !== JSON.stringify(entry.dark[property]),
  );

  const tokens = Object.fromEntries(
    Object.entries(entry.tokens ?? {}).filter(([property]) =>
      TEXT_PROPERTIES.includes(property),
    ),
  );

  return Object.keys(light).length > 0
    ? {
        key,
        light,
        dark: pick(entry.dark),
        perScheme: reads,
        ...(Object.keys(tokens).length > 0 ? { tokens } : {}),
      }
    : undefined;
};

/** The entries, rules and text twin of one scope. */
const entriesOf = (
  scope: Scope,
  contexts: Readonly<Record<ColorScheme, Map<string, NativeContext>>>,
  counter: { next: number },
): Made => {
  const made: Made = { entries: [], rules: [] };
  for (const piece of pieces(scope)) {
    const key = piece.key ?? `${scope.key}${piece.suffix}`;
    const node = piece.node ?? scope.node;
    const entry = makeEntry(
      key,
      { pairs: piece.pairs, hatch: piece.hatch },
      {
        light: contexts.light.get(node) as NativeContext,
        dark: contexts.dark.get(node) as NativeContext,
      },
      scope.where,
    );

    if (entry) {
      made.entries.push(entry);
    }
    if (entry && !piece.noRule) {
      made.rules.push({
        key,
        ...(piece.when ? { when: piece.when } : {}),
        node,
        rank: piece.rank,
        order: counter.next++,
      });
    }
  }

  return { ...made, twin: scopeTwin(scope, made) };
};

/** The text twin of a root scope's own declarations (not of its states, `nth` or media: 5.4). */
const scopeTwin = (scope: Scope, made: Made): NativeEntry | undefined => {
  const own = made.entries.find((entry) => entry.key === scope.key);

  return scope.node === ROOT && own
    ? twinOf(own, `${scope.key}~text`)
    : undefined;
};

const checkHitSlop = (value: unknown, where: Where): void => {
  const at = within(within(where, "native"), "hitSlop");
  const sides = isNode(value) ? Object.entries(value) : [];
  const valid =
    value === undefined ||
    (typeof value === "number" && Number.isFinite(value)) ||
    (sides.length > 0 &&
      sides.every(
        ([side, size]) =>
          (BOX_SIDES as readonly string[]).includes(side) &&
          typeof size === "number" &&
          Number.isFinite(size),
      ));

  if (!valid) {
    throw failAt(
      at,
      "hitSlop is a number or { top, right, bottom, left } of numbers",
    );
  }
};

/** The rules of one node, in the order the web cascade applies them: by selector rank, then by where the web writes them. */
const planOf = (rules: readonly Ranked[], node: string): PlanRule[] =>
  rules
    .filter((rule) => rule.node === node)
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .map(({ key, when }) => ({ key, ...(when ? { when } : {}) }));

/** The rules that apply the root's text twins, which every child's plan starts with, in the root's order (5.4). */
const twinRulesOf = (
  scopes: readonly Scope[],
  twins: readonly NativeEntry[],
): PlanRule[] =>
  twins.map((twin) => {
    const variant = scopes.find(
      (scope) => `${scope.key}~text` === twin.key,
    )?.variant;

    return {
      key: twin.key,
      ...(variant === undefined ? {} : { when: { variant } }),
    };
  });

/**
 * Compiles a block's definition to its native output (contract 5.3): one StyleSheet entry for the root, each
 * child, each variant and each child under a variant (and for the `nth` and state entries), the plan that
 * says which apply when, in the order the web cascade applies them, and the root's text twins (5.4).
 *
 * @param name The block's root class name.
 * @param definition The definition, as `defineBlock` received it.
 * @param file The block file, for the error messages.
 * @throws BuildError naming the file and the key of whatever cannot be written on native.
 */
export const compileNative = (
  name: string,
  definition: unknown,
  file: string,
): NativeBlock => {
  const where: Where = { file, path: name };
  const root = partition("root", definition, where);
  const scopes = scopesOf(name, root, file);
  const contexts = {
    light: contextOf(scopes, "light"),
    dark: contextOf(scopes, "dark"),
  };
  const counter = { next: 0 };

  checkHitSlop(root.native.hitSlop, where);
  scopes.forEach((scope) => {
    if (
      scope.parts.native.hitSlop !== undefined &&
      (scope.node !== ROOT || scope.variant !== undefined)
    ) {
      throw failAt(
        within(within(scope.where, "native"), "hitSlop"),
        "hitSlop is valid on the root only: it is a prop of the root element, not of a child or a variant",
      );
    }
  });
  const made = scopes.map((scope) => entriesOf(scope, contexts, counter));
  const rules = made.flatMap((item) => item.rules);
  const twins = made.flatMap((item) => (item.twin ? [item.twin] : []));
  const twinRules = twinRulesOf(scopes, twins);

  return {
    structure: structureOf(root, scopes),
    entries: made.flatMap((item) =>
      item.twin ? [...item.entries, item.twin] : item.entries,
    ),
    plan: {
      root: planOf(rules, ROOT),
      children: Object.fromEntries(
        Object.keys(root.children).map((child) => [
          child,
          [...twinRules, ...planOf(rules, child)],
        ]),
      ),
    },
  };
};
