import {
  explainUnless,
  isNthName,
  MEDIA_KEYS,
  NATIVE_HATCH_STATE_KEYS,
  NATIVE_STATES,
  PRINT,
  STATE_KEYS,
} from "@behivetech/blocks.core/build";
import { failAt, within, type Where } from "./build-error.js";
import {
  mappedColor,
  MAPPED_COLORS,
  MAPPED_PSEUDO,
  pseudoColorBlock,
} from "./native-colors.js";
import { type Pair } from "./native-value.js";
import { partition, type Node, type Parts } from "./partition.js";

/*
 * The entries a scope of a block makes on native (contract 5.3): its own declarations, each `nth` entry, each
 * state (and the children a state nests), each `media` entry and the `::placeholder` and `::selection` colors,
 * each with the rank the web cascade gives its selector. `native-rules.ts` turns them into the module.
 */

/** When a rule of the plan applies (contract 5.3); every set member must hold. */
export interface PlanWhen {
  readonly variant?: string;
  readonly state?: string;
  /** Several states that must all hold (a state nested in a state); set instead of `state`. */
  readonly states?: readonly string[];
  /** The states and variants the rule does not apply under, as far as native knows them. */
  readonly unless?: {
    readonly states?: readonly string[];
    readonly variants?: readonly string[];
  };
  /** A state of the root that a child's rule waits on (`states.hover.children.label`). */
  readonly rootState?: string;
  readonly nth?: string;
  readonly media?: string;
}

/** One rule of a node's plan: a StyleSheet entry and when it applies. */
export interface PlanRule {
  readonly key: string;
  readonly when?: PlanWhen;
}

export const ROOT = "root";
/** A root, a variant, a child or a child under a variant: where a set of declarations belongs. */
export interface Scope {
  readonly key: string;
  readonly node: string;
  readonly variant?: string;
  /** The children the root declares, which a state of the root or a variant may nest. */
  readonly declared: readonly string[];
  readonly parts: Parts;
  readonly where: Where;
}

export const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The universal properties of the `native` hatch (everything but `states` and `hitSlop`), in the order written. */
export const hatchPairs = (parts: Parts): Pair[] =>
  Object.entries(parts.native).filter(
    ([key]) => key !== "states" && key !== "hitSlop",
  );

export const checkName = (
  names: readonly string[],
  group: string,
  key: string,
  where: Where,
): void => {
  if (!names.includes(key)) {
    throw failAt(
      within(within(where, group), key),
      `is not one of ${names.join(", ")}`,
    );
  }
};

/** One state of a scope as native reads it: the states that must hold, what the entry sets, and what it nests. */
interface StateRead {
  readonly chain: readonly string[];
  readonly pairs: Pair[];
  readonly hatch: Pair[];
  readonly unless: PlanWhen["unless"];
  readonly web: boolean;
  readonly nested: Array<{ child: string; pairs: Pair[] }>;
  /** Whether the entry has an `unless`, which adds a class to its selector on the web whether native reads it or not. */
  readonly counted: boolean;
}

/** What native keeps of an `unless`: the states it knows and every variant; `undefined` when nothing is left. */
const nativeUnless = (
  unless: Node,
  where: Where,
): PlanWhen["unless"] | undefined => {
  const reason =
    Object.keys(unless).length > 0 ? explainUnless(unless) : undefined;

  if (reason) {
    throw failAt(within(where, "unless"), reason);
  }
  const given = unless as {
    states?: readonly string[];
    variants?: readonly string[];
  };
  const states = (given.states ?? []).filter((state) =>
    NATIVE_STATES.includes(state),
  );
  const variants = given.variants ?? [];

  return states.length || variants.length
    ? {
        ...(states.length ? { states } : {}),
        ...(variants.length ? { variants } : {}),
      }
    : undefined;
};

/**
 * The states of a scope, in the order of `STATE_KEYS` as the web writes them, each with the states it nests: the
 * `states` entry, then the `native.states` one at the top (same rank). A state native does not know (`focus`,
 * `empty`, ...) is left out with everything it nests; the report says so.
 */
const stateEntries = (
  scope: Scope,
  states: Node = scope.parts.states,
  chain: readonly string[] = [],
  where: Where = scope.where,
): StateRead[] => {
  const press =
    chain.length === 0 && isNode(scope.parts.native.states)
      ? (scope.parts.native.states as Node)
      : {};
  const names = STATE_KEYS.filter(
    (state) => Object.hasOwn(states, state) || Object.hasOwn(press, state),
  );
  const unknown = Object.keys(states).find((key) => !STATE_KEYS.includes(key));

  if (unknown !== undefined) {
    checkName(STATE_KEYS, "states", unknown, where);
  }
  const unknownPress = Object.keys(press).find(
    (key) => !STATE_KEYS.includes(key),
  );

  if (unknownPress !== undefined) {
    checkName(
      NATIVE_HATCH_STATE_KEYS,
      "native.states",
      unknownPress,
      scope.where,
    );
  }

  return names.flatMap((state) => {
    const at = within(within(where, "states"), state);
    const next = [...chain, state];
    const hatchEntry = Object.hasOwn(press, state)
      ? partition(
          "entry",
          press[state],
          within(within(scope.where, "native.states"), state),
        ).style
      : [];

    if (Object.hasOwn(press, state)) {
      checkName(NATIVE_HATCH_STATE_KEYS, "native.states", state, scope.where);
    }
    // an own entry is read whole; the `native.states` one adds its pairs
    const parsed = Object.hasOwn(states, state)
      ? partition(
          chain.length === 0 ? "state" : "childState",
          states[state],
          at,
        )
      : undefined;
    const unless = parsed ? nativeUnless(parsed.unless, at) : undefined;
    const known = next.every((name) => NATIVE_STATES.includes(name));
    // a child's own state nests children on the web only: the state belongs to that child's element, not the root's
    const nested =
      parsed && scope.node === ROOT
        ? Object.entries(parsed.children).map(([child, definition]) => ({
            child,
            pairs: [
              ...partition(
                "stateChild",
                definition,
                within(within(at, "children"), child),
              ).style,
            ],
          }))
        : [];
    const own: StateRead = {
      chain: next,
      pairs: parsed ? [...parsed.style] : [],
      hatch: [...hatchEntry],
      unless,
      web: false,
      nested,
      counted: parsed !== undefined && Object.keys(parsed.unless).length > 0,
    };

    return known
      ? [own, ...(parsed ? stateEntries(scope, parsed.states, next, at) : [])]
      : [];
  });
};

/**
 * The `media` entries of a scope, in the order the web writes them (`MEDIA_KEYS`; `print` is the web only, so it is left out). A media entry ranks as the
 * scope's own selector, as `@media` does not add to the specificity, so a state or `nth` rule of the scope
 * (one class more) beats it on both platforms, as on the web.
 */
const mediaPieces = (scope: Scope, rank: number) => {
  const variant = scope.variant === undefined ? {} : { variant: scope.variant };

  return MEDIA_KEYS.filter(
    (key) => key !== PRINT && Object.hasOwn(scope.parts.media, key),
  ).map((key) => ({
    suffix: `@${key}`,
    rank,
    pairs: partition(
      "media",
      scope.parts.media[key],
      within(within(scope.where, "media"), key),
    ).style,
    hatch: [] as Pair[],
    when: { ...variant, media: key },
  }));
};

/**
 * `::placeholder` and `::selection` colors map to the props `placeholderTextColor` and `selectionColor`
 * (native has no pseudo-elements): the base entry of the root or a child reads the `color` of
 * `web["&::placeholder"]` and the `backgroundColor`, else `color`, of `web["&::selection"]`, and the resolver
 * returns them as props. A variant's are not read, and neither is a value that is not a universal color
 * (`currentColor`); the report says so, and the web keeps the pseudo-elements.
 */
const colorPieces = (scope: Scope): Piece[] =>
  scope.variant === undefined
    ? Object.keys(MAPPED_COLORS).flatMap((selector) => {
        const named = Object.keys(MAPPED_PSEUDO).find(
          (name) => MAPPED_PSEUDO[name] === selector,
        );
        // the named `pseudo` entry wins over the selector key it replaces
        const color = mappedColor(
          named !== undefined && Object.hasOwn(scope.parts.pseudo, named)
            ? pseudoColorBlock(scope.parts.pseudo[named])
            : scope.parts.web[selector],
          selector,
        );

        return color.kind === "mapped"
          ? [
              {
                suffix: selector.slice(1),
                rank: 1,
                pairs: [["color", color.value]] as Pair[],
                hatch: [] as Pair[],
                noRule: true,
              },
            ]
          : [];
      })
    : [];

/** One entry a scope makes: where it goes (`key`, else the scope's key and `suffix`), what it holds and when it applies. */
export interface Piece {
  readonly suffix: string;
  readonly rank: number;
  readonly pairs: readonly Pair[];
  readonly hatch: readonly Pair[];
  readonly when?: PlanWhen;
  /** The whole key of the entry, when it is not the scope's key and a suffix. */
  readonly key?: string;
  /** The node the entry styles, when it is not the scope's (a child a state of the root nests). */
  readonly node?: string;
  /** An entry that is read as a prop (`::placeholder`) and is in no plan. */
  readonly noRule?: boolean;
}

/** The pieces of a scope that make entries: its own declarations, then each `nth` entry, each state, each `media` entry. */
export const pieces = (scope: Scope): Piece[] => {
  const variant = scope.variant === undefined ? {} : { variant: scope.variant };
  const rank = (scope.variant === undefined ? 1 : 2) as number;
  const nth = Object.entries(scope.parts.nth).map(([key, entry]) => {
    if (!isNthName(key)) {
      throw failAt(
        within(within(scope.where, "nth"), key),
        'is not a named position or a formula such as "3n" or "3n+2"',
      );
    }

    return {
      suffix: `:${key}`,
      rank: rank + 1,
      // the children an entry nests are written to the CSS only (the report lists them)
      pairs: partition(
        "nthEntry",
        entry,
        within(within(scope.where, "nth"), key),
      ).style,
      hatch: [] as Pair[],
      when: { ...variant, nth: key },
    };
  });
  const states = stateEntries(scope).flatMap(
    ({ chain, pairs, hatch, nested, unless, counted }): Piece[] => {
      const state = chain.join(":");
      const last = chain[chain.length - 1] as string;
      const extra = counted ? 1 : 0;
      const when = {
        ...variant,
        ...(chain.length === 1 ? { state: last } : { states: chain }),
        ...(unless ? { unless } : {}),
      };

      return [
        {
          suffix: `:${state}`,
          rank: rank + chain.length + extra,
          pairs,
          hatch,
          when,
        },
        // `.Root:hover .Root__label` is two classes more than the child's own selector
        ...nested.map(({ child, pairs: childPairs }) => {
          if (!scope.declared.includes(child)) {
            throw failAt(
              within(
                within(within(scope.where, "states"), last),
                `children.${child}`,
              ),
              "is not declared in the top-level children",
            );
          }

          return {
            suffix: "",
            key: `${scope.variant === undefined ? "" : scope.key}__${child}^${state}`,
            node: child,
            rank: rank + chain.length + extra + 1,
            pairs: childPairs,
            hatch: [] as Pair[],
            when: {
              ...variant,
              rootState: last,
              ...(unless ? { unless } : {}),
            },
          };
        }),
      ];
    },
  );
  const colors = colorPieces(scope);

  return [
    {
      suffix: "",
      rank,
      pairs: scope.parts.style,
      hatch: hatchPairs(scope.parts),
      when: scope.variant === undefined ? undefined : variant,
    },
    ...nth,
    ...states,
    ...mediaPieces(scope, rank),
    ...colors,
  ];
};
