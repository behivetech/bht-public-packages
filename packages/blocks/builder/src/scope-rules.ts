import {
  containerPrelude,
  CSS_IDENTIFIER,
  explainUnless,
  isMediaCondition,
  isNthName,
  isValidKey,
  MEDIA_KEYS,
  PRINT,
  PSEUDO_KEYS,
  REDUCED_MOTION,
  STATE_KEYS,
  WEB_AT_RULES,
} from "@behivetech/blocks.core/build";
import { failAt, within, type Where } from "./build-error.js";
import { cssProperty } from "./kebab.js";
import { partition, type Node, type Parts } from "./partition.js";
import { scopedSelector } from "./scoped-selector.js";
import {
  insideSelector,
  MEDIA_QUERIES,
  nthSelector,
  PSEUDO_SELECTORS,
  STATE_SELECTORS,
  unlessSelector,
} from "./selectors.js";
import { universalValue } from "./universal-value.js";
import { webDeclaration } from "./web-value.js";

/*
 * The CSS rules of one node of a block (contract 3.3 and 5.2, and contract 984, section 3): its declarations, then
 * `nth`, `states` in the order of `STATE_KEYS` (each with the children and the states it nests), the `pseudo`
 * elements of the node and of its states, the `web` selector blocks, `inside`, then `media`.
 */

/** One CSS rule: a selector and its declarations, inside a media or container query when `media` or `container` is set. */
export interface Rule {
  readonly selector: string;
  readonly declarations: readonly string[];
  /** The condition of the `@media` block the rule is written in, e.g. `(min-width: 48rem)`. */
  readonly media?: string;
  /** The prelude of the `@container` block the rule is written in, e.g. `site-header (min-width: 64rem)`. */
  readonly container?: string;
}

export const isRecord = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The universal properties of a node, in the order written. */
const styleDeclarations = (parts: Parts, where: Where): string[] =>
  parts.style.map(
    ([key, value]) =>
      `${cssProperty(key)}: ${universalValue(key, value, within(where, key))}`,
  );

/** The `web` declarations of a node: every key that is not a selector block or an at-rule. */
const webDeclarations = (parts: Parts, where: Where): string[] =>
  Object.entries(parts.web)
    .filter(([key]) => !key.startsWith("&") && !key.startsWith("@"))
    .map(([key, value]) =>
      webDeclaration(key, value, within(within(where, "web"), key)),
    );

/**
 * The `web` declarations of an entry that holds declarations only (a state, a pseudo-element, an `inside` entry): a
 * selector block or an at-rule there is an error, never dropped.
 */
const plainWebDeclarations = (parts: Parts, where: Where): string[] => {
  const key = Object.keys(parts.web).find(
    (name) => name.startsWith("&") || name.startsWith("@"),
  );

  if (key !== undefined) {
    throw failAt(
      within(within(where, "web"), key),
      "is not valid here: this entry's web holds declarations only, no selector block or at-rule",
    );
  }

  return webDeclarations(parts, where);
};

/** The declarations of an object of properties (a selector block of `web`, a keyframe). */
export const blockDeclarations = (block: unknown, where: Where): string[] => {
  if (!isRecord(block)) {
    throw failAt(where, "must be an object of declarations");
  }

  return Object.entries(block).map(([key, value]) =>
    webDeclaration(key, value, within(where, key)),
  );
};

/** The rules of an `nth` entry: its own, then those of the children it nests; the pseudo-element rules of those children apart, as a state's are. */
interface NthRules {
  readonly rules: Rule[];
  readonly pseudos: Rule[];
}

/**
 * The `nth` rules of a node, in the order written: a name of `NTH_KEYS` or a formula (`"3n+2"`). An entry of the root, a
 * variant or a child (`nest` is set) may nest the children the block declares, as a state may
 * (`.Root__body-row:last-child .Root__cell`, contract 984, 3.5); the entry of a `media` entry holds style properties only.
 */
const nthRules = (
  selector: string,
  parts: Parts,
  where: Where,
  nest?: Nest,
): NthRules => {
  const result: NthRules = { rules: [], pseudos: [] };

  for (const [key, entry] of Object.entries(parts.nth)) {
    const at = within(within(where, "nth"), key);

    if (!isNthName(key)) {
      throw failAt(
        at,
        'is not a named position (first, last, odd, even, notFirst, notLast, lastOfMany) or a formula such as "3n" or "3n+2"',
      );
    }
    const parsed = partition(nest ? "nthEntry" : "entry", entry, at);
    const position = `${selector}${nthSelector(key)}`;
    const own = styleDeclarations(parsed, at);
    const children = Object.entries(parsed.children).map(
      ([child, definition]) => {
        const childAt = within(within(at, "children"), child);

        if (!nest?.declared.includes(child)) {
          throw failAt(childAt, "is not declared in the top-level children");
        }
        const childParts = partition("stateChild", definition, childAt);
        const childSelector = `${position} ${nest.child(child)}`;

        return {
          rule: {
            selector: childSelector,
            declarations: [
              ...styleDeclarations(childParts, childAt),
              ...plainWebDeclarations(childParts, childAt),
            ],
          },
          pseudos: pseudoRules(childSelector, childParts.pseudo, childAt),
        };
      },
    );

    result.rules.push(
      ...(own.length || children.length === 0
        ? [{ selector: position, declarations: own }]
        : []),
      ...children
        .filter(
          ({ rule, pseudos }) =>
            rule.declarations.length > 0 || pseudos.length === 0,
        )
        .map(({ rule }) => rule),
    );
    result.pseudos.push(...children.flatMap(({ pseudos }) => pseudos));
  }

  return result;
};

/** The `web` key of a plain `:focus` block: written just before the node's `focusVisible` state, so that wins over it (#921). Kept for the selector keys that have not migrated to `states.focus`. */
export const PLAIN_FOCUS_KEY = "&:focus";

/** The `web` selector blocks of a node that `keep` accepts, as rules. */
const webBlocks = (
  selector: string,
  parts: Parts,
  where: Where,
  keep: (key: string) => boolean,
): Rule[] =>
  Object.entries(parts.web)
    .filter(([key]) => key.startsWith("&") && keep(key))
    .map(([key, block]) => ({
      // every `&` is the node's selector (contract 4.5), so `"&:hover, &:focus-visible"` is two selectors
      selector: scopedSelector(
        key,
        selector,
        within(within(where, "web"), key),
      ),
      declarations: blockDeclarations(block, within(within(where, "web"), key)),
    }));

const isPlainFocus = (key: string): boolean => key.trim() === PLAIN_FOCUS_KEY;

/**
 * What a state of a node may nest: the children the root declares, and the selector of one under the node (a state
 * of the root, a variant or a child restyles a declared child while it holds). `onRoot` is whether the node is the
 * root or a variant, where an `unless` may name variants.
 */
interface Nest {
  readonly declared: readonly string[];
  readonly child: (child: string) => string;
  readonly onRoot: boolean;
}

/** The block a rule belongs to, for the variant classes of `unless` and `inside` (the root class name). */
interface Owner {
  readonly name: string;
}

/**
 * The rules of the `pseudo` map of one selector (contract 984, 3.1): `::before`, `::after`, `::placeholder`,
 * `::selection`, `::backdrop` and `::-webkit-details-marker`, in that order whatever order they were written in.
 * An entry writes its universal properties, then its `web` declarations; one with none writes no rule.
 */
const pseudoRules = (selector: string, pseudo: Node, where: Where): Rule[] => {
  const at = within(where, "pseudo");
  const unknown = Object.keys(pseudo).find((key) => !PSEUDO_KEYS.includes(key));

  if (unknown !== undefined) {
    throw failAt(
      within(at, unknown),
      `is not one of ${PSEUDO_KEYS.join(", ")}`,
    );
  }

  return PSEUDO_KEYS.filter((key) => Object.hasOwn(pseudo, key)).flatMap(
    (key) => {
      const entryAt = within(at, key);
      const entry = partition("pseudo", pseudo[key], entryAt);
      const declarations = [
        ...styleDeclarations(entry, entryAt),
        ...plainWebDeclarations(entry, entryAt),
      ];

      return declarations.length
        ? [
            {
              selector: `${selector}${PSEUDO_SELECTORS[key]}`,
              declarations,
            },
          ]
        : [];
    },
  );
};

/** The `:not(...)` of a state's `unless`, or an empty string; the variants must be the block's own. */
const unlessOf = (
  owner: Owner,
  declaredVariants: readonly string[],
  parsed: Parts,
  where: Where,
  onRoot: boolean,
): string => {
  let text = "";

  if (Object.keys(parsed.unless).length > 0) {
    const reason = explainUnless(parsed.unless);
    const at = within(where, "unless");

    if (reason) {
      throw failAt(at, reason);
    }
    const unless = parsed.unless as {
      states?: readonly string[];
      variants?: readonly string[];
    };
    if ((unless.variants ?? []).length > 0 && !onRoot) {
      throw failAt(
        within(at, "variants"),
        "is only valid on the root and on a variant: a modifier class sits on the block's root element, so `:not(.Root--v)` on a child would always match",
      );
    }
    const missing = (unless.variants ?? []).find(
      (variant) => !declaredVariants.includes(variant),
    );

    if (missing !== undefined) {
      throw failAt(
        within(at, "variants"),
        `"${missing}" is not a variant of ${owner.name}`,
      );
    }
    text = unlessSelector(owner.name, {
      states: unless.states ?? [],
      variants: unless.variants ?? [],
    });
  }

  return text;
};

/** The rules of a state: its own, then those of the children it nests and the states it nests, and its pseudo-element rules to go after the node's own. */
interface StateRules {
  readonly rules: Rule[];
  readonly pseudos: Rule[];
}

/** What the states of a node need to know besides the node's selector. */
interface StateContext {
  readonly owner: Owner;
  readonly variants: readonly string[];
  readonly nest?: Nest;
  /** Whether the node is the root or a variant, where an `unless` may name variants: a modifier class sits on the root element. */
  readonly onRoot: boolean;
}

/**
 * The rules of the `states` of a node, in the order of `STATE_KEYS` whatever order they were written in
 * (contract 984, section 3): each state's own rule (with its `unless`), the rules of the children it nests
 * (`.Root:hover .Root__label`, the issue's decision: a state may nest `children`, like a variant), then those of the states
 * it nests (`:focus-visible:active`). A state with nothing but children or states writes no rule of its own. The
 * pseudo-element rules of a state, its children and its nested states are returned apart: they go after the
 * node's own `pseudo`.
 */
const stateRules = (
  context: StateContext,
  selector: string,
  states: Node,
  where: Where,
  top: boolean,
): StateRules => {
  const at = within(where, "states");
  const result: StateRules = { rules: [], pseudos: [] };
  const unknown = Object.keys(states).find((key) => !STATE_KEYS.includes(key));

  if (unknown !== undefined) {
    throw failAt(within(at, unknown), `is not one of ${STATE_KEYS.join(", ")}`);
  }
  for (const key of STATE_KEYS.filter((name) => Object.hasOwn(states, name))) {
    const entryAt = within(at, key);
    const nest = top ? context.nest : undefined;
    const parsed = partition(
      nest ? "state" : "childState",
      states[key],
      entryAt,
    );
    const state = `${selector}${STATE_SELECTORS[key]}${unlessOf(context.owner, context.variants, parsed, entryAt, context.onRoot)}`;
    const own = [
      ...styleDeclarations(parsed, entryAt),
      ...plainWebDeclarations(parsed, entryAt),
    ];
    const children = Object.entries(parsed.children).map(
      ([child, definition]) => {
        const childAt = within(within(entryAt, "children"), child);

        if (!nest?.declared.includes(child)) {
          throw failAt(childAt, "is not declared in the top-level children");
        }
        const childParts = partition("stateChild", definition, childAt);
        const childSelector = `${state} ${nest.child(child)}`;

        return {
          rule: {
            selector: childSelector,
            declarations: [
              ...styleDeclarations(childParts, childAt),
              ...plainWebDeclarations(childParts, childAt),
            ],
          },
          pseudos: pseudoRules(childSelector, childParts.pseudo, childAt),
        };
      },
    );
    const nested = stateRules(context, state, parsed.states, entryAt, false);
    const pseudos = pseudoRules(state, parsed.pseudo, entryAt);

    result.rules.push(
      ...(own.length ||
      (children.length === 0 &&
        nested.rules.length === 0 &&
        pseudos.length === 0)
        ? [{ selector: state, declarations: own }]
        : []),
      ...children
        .filter(
          ({ rule, pseudos: own }) =>
            rule.declarations.length > 0 || own.length === 0,
        )
        .map(({ rule }) => rule),
      ...nested.rules,
    );
    result.pseudos.push(
      ...pseudos,
      ...children.flatMap(({ pseudos }) => pseudos),
      ...nested.pseudos,
    );
  }

  return result;
};

/**
 * The `inside` rules of a node (contract 984, 3.7): its own styles while an ancestor block has a variant, written
 * `.Anc--v .Node`, in the order the entries are written. The other block and its variant are checked here, so a
 * variant it does not have fails the build and names the entry.
 */
const insideRules = (selector: string, parts: Parts, where: Where): Rule[] => {
  let rules: Rule[] = [];

  if (parts.inside !== undefined) {
    if (!Array.isArray(parts.inside)) {
      throw failAt(within(where, "inside"), "must be a list of entries");
    }
    rules = (parts.inside as unknown[]).map((entry, index) => {
      const at = within(where, `inside[${index}]`);

      if (!isRecord(entry)) {
        throw failAt(at, "must be an object");
      }
      const block = entry.block;
      const name = isRecord(block) ? block.name : undefined;
      const definition = isRecord(block) ? block.definition : undefined;

      if (
        typeof name !== "string" ||
        !CSS_IDENTIFIER.test(name) ||
        !isRecord(definition)
      ) {
        throw failAt(
          within(at, "block"),
          "must be a block made by defineBlock, imported from its .block.ts file",
        );
      }
      const variants = isRecord(definition.variants)
        ? Object.keys(definition.variants)
        : [];

      if (
        typeof entry.variant !== "string" ||
        !isValidKey(entry.variant) ||
        !variants.includes(entry.variant)
      ) {
        throw failAt(
          within(at, "variant"),
          `${JSON.stringify(entry.variant)} is not a variant of ${name} (it has ${variants.length ? variants.join(", ") : "none"})`,
        );
      }
      const parsed = partition(
        "pseudo",
        Object.fromEntries(
          Object.entries(entry).filter(
            ([key]) => key !== "block" && key !== "variant",
          ),
        ),
        at,
      );

      return {
        selector: insideSelector(name, entry.variant, selector),
        declarations: [
          ...styleDeclarations(parsed, at),
          ...plainWebDeclarations(parsed, at),
        ],
      };
    });
  }

  return rules;
};

/**
 * The rules of the named keys a media entry or an `@media` / `@container` block of `web` holds (contract 984,
 * section 5): `nth`, then `states` (each with its `unless` and the states it nests), then the `pseudo` elements of the
 * node and of its states, all inside `extra`. A state here nests no children.
 */
const namedRules = (
  context: StateContext,
  selector: string,
  parts: Parts,
  where: Where,
  extra: Pick<Rule, "media" | "container">,
): Rule[] => {
  const { rules: states, pseudos } = stateRules(
    { ...context, nest: undefined },
    selector,
    parts.states,
    where,
    true,
  );

  return [
    ...nthRules(selector, parts, where).rules,
    ...states,
    ...pseudoRules(selector, parts.pseudo, where),
    ...pseudos,
  ].map((rule) => ({ ...rule, ...extra }));
};

/** The named keys an `@media` or `@container` block of `web` holds beside its declarations (contract 984, section 5). */
const AT_RULE_NAMED = ["nth", "states", "pseudo"] as const;

/**
 * The rules of an object of `web` declarations and `&` selector blocks that is not the node's own (a media entry's
 * `web`, a container query): its declarations on `selector`, then each block on its selector, then (for the blocks
 * that hold them, given a `named` context) the rules of its `nth`, `states` and `pseudo` keys, all inside `extra`.
 * An at-rule is an error here.
 */
const nestedRules = (
  selector: string,
  block: unknown,
  where: Where,
  extra: Pick<Rule, "media" | "container">,
  named?: StateContext,
): Rule[] => {
  if (!isRecord(block)) {
    throw failAt(where, "must be an object");
  }
  const at = Object.keys(block).find((key) => key.startsWith("@"));

  if (at) {
    throw failAt(
      within(where, at),
      "is an at-rule, which is not valid here: it holds declarations and & selector blocks",
    );
  }
  const isNamed = (key: string): boolean =>
    named !== undefined && (AT_RULE_NAMED as readonly string[]).includes(key);
  const own = Object.entries(block)
    .filter(([key]) => !key.startsWith("&") && !isNamed(key))
    .map(([key, value]) => webDeclaration(key, value, within(where, key)));
  const keys = Object.fromEntries(
    Object.entries(block).filter(([key]) => isNamed(key)),
  );

  return [
    ...(own.length ? [{ selector, declarations: own, ...extra }] : []),
    ...Object.entries(block)
      .filter(([key]) => key.startsWith("&"))
      .map(([key, value]) => ({
        selector: scopedSelector(key, selector, within(where, key)),
        declarations: blockDeclarations(value, within(where, key)),
        ...extra,
      })),
    ...(named === undefined
      ? []
      : namedRules(
          named,
          selector,
          partition("media", keys, where),
          where,
          extra,
        )),
  ];
};

/**
 * The `media` rules of a node: each key checked against the vocabulary, written in the order of `MEDIA_KEYS`
 * (the narrowest first, then the breakpoints, reduced motion and print) whatever order they were written in. An
 * entry writes its universal properties, then its `web` declarations, then its `web` selector blocks (#578, #580),
 * then its named keys (`nth`, `states`, `pseudo`; contract 984, section 5); none for an entry with no declarations.
 */
const mediaRules =
  (names: readonly string[]) =>
  (
    context: StateContext,
    selector: string,
    parts: Parts,
    where: Where,
  ): Rule[] => {
    const at = within(where, "media");

    return names
      .filter((key) => Object.hasOwn(parts.media, key))
      .flatMap((key) => {
        const entryAt = within(at, key);
        const entry = partition("media", parts.media[key], entryAt);
        const media = MEDIA_QUERIES[key] as string;
        const own = styleDeclarations(entry, entryAt);
        const web = nestedRules(selector, entry.web, within(entryAt, "web"), {
          media,
        });
        const [first, ...rest] = web;
        const merged =
          first?.selector === selector
            ? [
                { ...first, declarations: [...own, ...first.declarations] },
                ...rest,
              ]
            : [
                ...(own.length ? [{ selector, declarations: own, media }] : []),
                ...web,
              ];

        return [
          ...merged,
          ...namedRules(context, selector, entry, entryAt, { media }),
        ];
      });
  };

/** The `media` entries that are a width: written before the node's `@media` blocks of `web`. */
const breakpointRules = mediaRules(
  MEDIA_KEYS.filter((key) => key !== REDUCED_MOTION && key !== PRINT),
);

/** Reduced motion and print: written after the `@media` blocks of `web`, so they are the last word. */
const overrideRules = mediaRules([REDUCED_MOTION, PRINT]);

/**
 * The `@container <name> (<condition>)` blocks of a node's `web`, written after its media rules: the node's rules at
 * that container width. A breakpoint's name stands for its query (`@container site-header lg`).
 */
const containerRules = (
  context: StateContext,
  selector: string,
  parts: Parts,
  where: Where,
): Rule[] =>
  Object.entries(parts.web)
    .filter(([key]) => key.startsWith(WEB_AT_RULES.container))
    .flatMap(([key, block]) => {
      const at = within(within(where, "web"), key);
      const container = containerPrelude(
        key.slice(WEB_AT_RULES.container.length).trim(),
      );

      if (container === undefined) {
        throw failAt(
          at,
          "needs a container name and a condition in parentheses, or a breakpoint: @container <name> (<condition>), @container <name> lg",
        );
      }

      return nestedRules(selector, block, at, { container }, context);
    });

/**
 * The `@media (<condition>)` blocks of a node's `web` (#866), written after its width `media` rules and before its
 * reduced-motion and print rules: the node's rules under that condition, as given.
 */
const webMediaRules = (
  context: StateContext,
  selector: string,
  parts: Parts,
  where: Where,
): Rule[] =>
  Object.entries(parts.web)
    .filter(([key]) => key.startsWith(WEB_AT_RULES.media))
    .flatMap(([key, block]) => {
      const at = within(within(where, "web"), key);
      const media = key.slice(WEB_AT_RULES.media.length).trim();

      if (!isMediaCondition(media)) {
        throw failAt(
          at,
          "needs a condition in parentheses: @media (<condition>)",
        );
      }

      return nestedRules(selector, block, at, { media }, context);
    });

/**
 * The rules of one node under `selector`, in the order of contract 3.3 and contract 984, section 3: its declarations,
 * then `nth`, `states` (a plain `&:focus` block of `web` goes just before the `focusVisible` state), the `pseudo`
 * elements of the node and of its states, the other `web` selector blocks, `inside`, the width `media` entries, the
 * `@media` blocks of `web`, then `reducedMotion` and `print` (so a reduced-motion override follows the transition
 * it overrides and nothing beats it), then the `@container` blocks.
 *
 * @param owner The block the node belongs to: the root class name its variants are classes of.
 * @param variants The variants the block declares, which an `unless` may name.
 */
export const scopeRules = (
  owner: Owner,
  variants: readonly string[],
  selector: string,
  parts: Parts,
  where: Where,
  nest?: Nest,
): Rule[] => {
  const declarations = [
    ...styleDeclarations(parts, where),
    ...webDeclarations(parts, where),
  ];
  const own: Rule[] = declarations.length ? [{ selector, declarations }] : [];
  const context: StateContext = {
    owner,
    variants,
    nest,
    onRoot: nest?.onRoot === true,
  };
  const { rules: states, pseudos } = stateRules(
    context,
    selector,
    parts.states,
    where,
    true,
  );
  const visible = states.findIndex(
    (rule) => rule.selector === `${selector}${STATE_SELECTORS.focusVisible}`,
  );
  // a plain `:focus` is written right before the `focusVisible` state, so that wins over it; with no such state it
  // stays with the other `web` selector blocks, after the states, as it always was
  const moved = visible >= 0;
  const statesWithFocus = moved
    ? [
        ...states.slice(0, visible),
        ...webBlocks(selector, parts, where, isPlainFocus),
        ...states.slice(visible),
      ]
    : states;

  const nth = nthRules(selector, parts, where, nest);

  return [
    ...own,
    ...nth.rules,
    ...statesWithFocus,
    ...pseudoRules(selector, parts.pseudo, where),
    ...nth.pseudos,
    ...pseudos,
    ...webBlocks(
      selector,
      parts,
      where,
      (key) => !(moved && isPlainFocus(key)),
    ),
    ...insideRules(selector, parts, where),
    ...breakpointRules(context, selector, parts, where),
    ...webMediaRules(context, selector, parts, where),
    ...overrideRules(context, selector, parts, where),
    ...containerRules(context, selector, parts, where),
  ];
};
