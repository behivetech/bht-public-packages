import { NTH_FORMULA } from "@behivetech/blocks.core/build";
import {
  NTH_SELECTORS,
  PSEUDO_SELECTORS,
  STATE_SELECTORS,
} from "../selectors.js";
import { escape } from "./escape.js";
import { remedyOf } from "./remedy.js";
import { toKey } from "./to-key.js";

/** The node of a block a selector styles. */
export type Target =
  | { readonly scope: "root" }
  | { readonly scope: "child"; readonly child: string }
  | { readonly scope: "variant"; readonly variant: string }
  | {
      readonly scope: "variantChild";
      readonly variant: string;
      readonly child: string;
    };

/** What the selector asks of that node, after the node's own selector. */
export type Placement =
  | { readonly kind: "node" }
  | {
      readonly kind: "state";
      readonly state: string;
      /** What `:not(...)` after the state excludes (`unless`), the state's own pseudo-element (`pseudo`), or both. */
      readonly unless?: Unless;
      readonly pseudo?: string;
    }
  | { readonly kind: "pseudo"; readonly pseudo: string }
  | { readonly kind: "nth"; readonly nth: string }
  | {
      readonly kind: "nested";
      readonly state: string;
      readonly child: string;
      /** The child's own pseudo-element (`:hover .Root__x::after`). */
      readonly pseudo?: string;
    }
  | {
      readonly kind: "nthNested";
      readonly nth: string;
      readonly child: string;
      readonly pseudo?: string;
    };

/** The states and variants of the block a `:not(...)` excludes. */
export interface Unless {
  readonly states: readonly string[];
  readonly variants: readonly string[];
}

/** A selector the block has no place for, with why. */
export interface NoMatch {
  readonly problem: string;
}

/** A kebab-case name as a class of the block spells it (`wide`, `icon-start`). */
export const KEBAB = "[a-z][a-z0-9]*(?:-[a-z0-9]+)*";
/** The end of a class name: no word character or dash follows it. */
export const END = String.raw`(?![\w-])`;

const invert = (table: Readonly<Record<string, string>>): Map<string, string> =>
  new Map(Object.entries(table).map(([key, selector]) => [selector, key]));

const STATES = invert(STATE_SELECTORS);
const NTHS = invert(NTH_SELECTORS);
const PSEUDOS = invert(PSEUDO_SELECTORS);

/** `:nth-child(3n + 2)` or `:nth-child(3n+2)` is the formula `3n+2` of `nth`, when it is one a block accepts. */
const formulaOf = (rest: string): string | undefined => {
  const found = /^:nth-child\((\d+)n(?:\s*\+\s*(\d+))?\)$/.exec(rest);
  const formula = found ? `${found[1]}n${found[2] ? `+${found[2]}` : ""}` : "";

  return NTH_FORMULA.test(formula) ? formula : undefined;
};

/**
 * What `:not(...)` after a state names, read as the block writes it: a list, in the order the states come first and the
 * variants after, each state one of the table's and each variant a modifier class of the block's root.
 */
const unlessOf = (list: string, root: string): Unless | undefined => {
  const states: string[] = [];
  const variants: string[] = [];
  const modifier = new RegExp(`^\\.${escape(root)}--(${KEBAB})$`);
  const parts = list.split(", ");
  let readable = parts.length > 0;

  for (const part of parts) {
    const variant = modifier.exec(part)?.[1];
    const key = variant ? toKey(variant) : undefined;

    if (STATES.has(part)) {
      if (variants.length > 0) {
        readable = false;
      }
      states.push(STATES.get(part) as string);
    } else if (key) {
      variants.push(key);
    } else {
      readable = false;
    }
  }

  return readable ? { states, variants } : undefined;
};

const NTH_PATTERN = [...NTHS.keys()]
  .sort((a, b) => b.length - a.length)
  .map(escape)
  .join("|");

/** The block's own child after a state or a position, and its pseudo-element when it has one: `.Root__cell::after`. */
const CHILD_REST = (root: string): string =>
  ` \\.${escape(root)}__(${KEBAB})${END}(::[a-z-]+)?$`;

/** A child and a pseudo-element read from the end of a selector, or `undefined` when the pseudo-element is not one of the block's. */
const childOf = (
  name: string | undefined,
  pseudo: string | undefined,
): { child: string; pseudo?: string } | undefined => {
  const child = name ? toKey(name) : undefined;
  const mapped = pseudo ? PSEUDOS.get(pseudo) : undefined;

  return child && (pseudo === undefined || mapped !== undefined)
    ? { child, ...(mapped ? { pseudo: mapped } : {}) }
    : undefined;
};

/** A named position or a formula, then the block's own child: `:last-child .Root__cell`, as the block writes `nth.last.children.cell`. */
const nthNestedRest = (
  rest: string,
  root: string,
): { nth: string; child: string; pseudo?: string } | undefined => {
  const found = new RegExp(
    `^(${NTH_PATTERN}|:nth-child\\(\\d+n(?:\\s*\\+\\s*\\d+)?\\))${CHILD_REST(root)}`,
  ).exec(rest);
  const position = found?.[1];
  const child = childOf(found?.[2], found?.[3]);
  const nth =
    position === undefined
      ? undefined
      : (NTHS.get(position) ?? formulaOf(position));

  return nth !== undefined && child !== undefined
    ? { nth, ...child }
    : undefined;
};

const STATE_PATTERN = [...STATES.keys()]
  .sort((a, b) => b.length - a.length)
  .map(escape)
  .join("|");

/** A state with a `:not(...)` after it, a pseudo-element after it, or both, as the block writes `unless` and a state's `pseudo`. */
const stateRest = (rest: string, root: string): Placement | undefined => {
  const found = new RegExp(
    `^(${STATE_PATTERN})(?::not\\(([^()]+)\\))?(::[a-z-]+)?$`,
  ).exec(rest);
  const unless = found?.[2] ? unlessOf(found[2], root) : undefined;
  const pseudo = found?.[3] ? PSEUDOS.get(found[3]) : undefined;
  let placement: Placement | undefined;

  if (found && found[1] && (found[2] || found[3])) {
    const readable =
      (found[2] === undefined || unless !== undefined) &&
      (found[3] === undefined || pseudo !== undefined);

    if (readable) {
      placement = {
        kind: "state",
        state: STATES.get(found[1]) as string,
        ...(unless ? { unless } : {}),
        ...(pseudo ? { pseudo } : {}),
      };
    }
  }

  return placement;
};

/**
 * What a selector after the node's own asks of that node, or why the block has no named key for it (and where the
 * contract puts its styles instead).
 */
export const placementOf = (
  rest: string,
  root: string,
): Placement | NoMatch => {
  const nested = new RegExp(
    `^(${[...STATES.keys()].map(escape).join("|")})${CHILD_REST(root)}`,
  ).exec(rest);
  const child = childOf(nested?.[2], nested?.[3]);
  let placement: Placement | NoMatch = { problem: remedyOf(rest, root) };
  const state = stateRest(rest, root);
  const position = nthNestedRest(rest, root);

  if (rest === "") {
    placement = { kind: "node" };
  } else if (STATES.has(rest)) {
    placement = { kind: "state", state: STATES.get(rest) as string };
  } else if (NTHS.has(rest)) {
    placement = { kind: "nth", nth: NTHS.get(rest) as string };
  } else if (formulaOf(rest) !== undefined) {
    placement = { kind: "nth", nth: formulaOf(rest) as string };
  } else if (PSEUDOS.has(rest)) {
    placement = { kind: "pseudo", pseudo: PSEUDOS.get(rest) as string };
  } else if (state) {
    placement = state;
  } else if (nested?.[1] && child) {
    placement = {
      kind: "nested",
      state: STATES.get(nested[1]) as string,
      ...child,
    };
  } else if (position) {
    placement = { kind: "nthNested", ...position };
  }

  return placement;
};
