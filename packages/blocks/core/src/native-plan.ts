import type {
  NativePayload,
  NativeRule,
  NativeWhen,
  NodeStates,
} from "./native-types.js";
import {
  BREAKPOINTS_REM,
  MAX_WIDTHS_REM,
  NTH_FORMULA,
  PRINT,
  REDUCED_MOTION,
  REM_DP,
} from "./reserved-keys.js";
import type { AnyBlock, Position } from "./types.js";

/*
 * What decides whether a rule of a native plan applies (contract 5.3, 5.5 and 5.6): the active variants, the
 * node's interaction states, its position among its siblings, the window width and reduced motion. Pure, so
 * `resolveBlock` and the hook share it and a test needs no renderer.
 */

/** What a node is resolved against. */
export interface Conditions {
  readonly active: ReadonlySet<string>;
  readonly states: NodeStates;
  /** The root's states, for a child's rule that a state of the root nests. */
  readonly rootStates: NodeStates;
  readonly position?: Position;
  /** The window width in dp. */
  readonly width: number;
  readonly reducedMotion: boolean;
}

/** The `nth` names and where in the siblings each holds; `index` is 0-based, CSS counts from 1 (5.5). */
const POSITION_RULES: Readonly<Record<string, (at: Position) => boolean>> = {
  first: ({ index }) => index === 0,
  last: ({ index, count }) => index === count - 1,
  odd: ({ index }) => index % 2 === 0,
  even: ({ index }) => index % 2 === 1,
  notFirst: ({ index }) => index > 0,
  notLast: ({ index, count }) => index < count - 1,
  lastOfMany: ({ index, count }) => count > 1 && index === count - 1,
};

const isState = (states: NodeStates, name: string): boolean =>
  Object.hasOwn(states, name) && states[name as keyof NodeStates] === true;

/** The `a` and `b` of a formula key (`"3n+2"`), or `undefined` for a name. */
const formulaOf = (name: string): { a: number; b: number } | undefined => {
  return NTH_FORMULA.test(name)
    ? { a: Number.parseInt(name, 10), b: Number(name.split("+")[1] ?? 0) }
    : undefined;
};

const nthHolds = (name: string, position: Position | undefined): boolean => {
  const formula = formulaOf(name);
  let held = false;

  if (position !== undefined && formula) {
    // `:nth-child(an + b)` matches the positions a·k + b for k from 0, counted from 1
    const at = position.index + 1 - formula.b;

    held = at >= 0 && at % formula.a === 0;
  } else if (position !== undefined && Object.hasOwn(POSITION_RULES, name)) {
    held = (POSITION_RULES[name] as (at: Position) => boolean)(position);
  }

  return held;
};

/**
 * A breakpoint holds when the window is at least its rem value times 16 dp wide; a max-width rule (`maxSm`),
 * while it is narrower than that; reduced motion, while the device asks for it; print never (native has none).
 */
const mediaHolds = (name: string, c: Conditions): boolean => {
  let holds = false;

  if (name === REDUCED_MOTION) {
    holds = c.reducedMotion;
  } else if (Object.hasOwn(MAX_WIDTHS_REM, name)) {
    holds = c.width < (MAX_WIDTHS_REM[name] as number) * REM_DP;
  } else if (name !== PRINT && Object.hasOwn(BREAKPOINTS_REM, name)) {
    holds = c.width >= (BREAKPOINTS_REM[name] as number) * REM_DP;
  }

  return holds;
};

/** The states a rule waits on: `state`, or the chain of `states`; `key` picks the member that names them. */
const waitedStates = (
  when: NativeWhen,
  key: "state" | "rootState",
): string[] => [
  ...(when[key] === undefined ? [] : [when[key]]),
  ...(key === "state" ? (when.states ?? []) : []),
];

/** Whether the rule's `unless` does not hold: none of its states is on and none of its variants is active. */
const unlessHolds = (when: NativeWhen, c: Conditions): boolean =>
  !(when.unless?.states ?? []).some((state) =>
    // a child's rule under a root state's `unless` asks the root
    isState(when.rootState === undefined ? c.states : c.rootStates, state),
  ) && !(when.unless?.variants ?? []).some((variant) => c.active.has(variant));

/** Whether every condition of `when` holds now. */
export const holds = (when: NativeWhen | undefined, c: Conditions): boolean =>
  when === undefined ||
  ((when.variant === undefined || c.active.has(when.variant)) &&
    waitedStates(when, "state").every((state) => isState(c.states, state)) &&
    unlessHolds(when, c) &&
    (when.rootState === undefined || isState(c.rootStates, when.rootState)) &&
    (when.nth === undefined || nthHolds(when.nth, c.position)) &&
    (when.media === undefined || mediaHolds(when.media, c)));

/**
 * The states a node's rules can use now: those of rules whose variant is on, so the node needs handlers only
 * for them (5.6). `key` picks the member that names the state: `state` for the node's own, `rootState` for the
 * root's that a child's rule waits on.
 */
export const statesUsed = (
  rules: readonly NativeRule[] | undefined,
  active: ReadonlySet<string>,
  key: "state" | "rootState" = "state",
): string[] => [
  ...new Set(
    (rules ?? []).flatMap((rule) => {
      const when = rule.when;
      const states =
        when === undefined
          ? []
          : [
              ...waitedStates(when, key),
              ...((key === "state") === (when.rootState === undefined)
                ? (when.unless?.states ?? [])
                : []),
            ];

      return when !== undefined &&
        (when.variant === undefined || active.has(when.variant))
        ? states
        : [];
    }),
  ),
];

/** Whether a node's rules include an `nth` rule: its position is then needed. */
export const usesPosition = (
  rules: readonly NativeRule[] | undefined,
): boolean => (rules ?? []).some((rule) => rule.when?.nth !== undefined);

/** What a block's rules read from the device: the window width (a breakpoint) and the reduced-motion setting. */
export interface Environment {
  readonly width: boolean;
  readonly reducedMotion: boolean;
}

const environments = new WeakMap<object, Environment>();

/** Whether any rule of the payload waits on a breakpoint or on reduced motion, so the hook subscribes only when one does. */
export const environmentOf = (
  payload: NativePayload<AnyBlock> | undefined,
): Environment => {
  let found: Environment = { width: false, reducedMotion: false };

  if (payload) {
    const cached = environments.get(payload);

    if (cached) {
      found = cached;
    } else {
      const media = [
        ...payload.plan.root,
        ...(Object.values(payload.plan.children) as NativeRule[][]).flat(),
      ].flatMap((rule) =>
        rule.when?.media === undefined ? [] : [rule.when.media],
      );

      found = {
        width: media.some((name) => name !== REDUCED_MOTION && name !== PRINT),
        reducedMotion: media.includes(REDUCED_MOTION),
      };
      environments.set(payload, found);
    }
  }

  return found;
};

/** The window widths at which a breakpoint starts to hold, smallest first, in dp. */
export const BREAKPOINT_WIDTHS: readonly number[] = Object.values(
  BREAKPOINTS_REM,
).map((rem) => rem * REM_DP);

/** How many breakpoints a window of `width` dp reaches: what the hook keeps, so a resize inside one re-renders nothing. */
export const reached = (width: number): number =>
  BREAKPOINT_WIDTHS.filter((at) => width >= at).length;

/** A width that reaches the same breakpoints as `count` (the lower bound of its band). */
export const widthOf = (count: number): number =>
  count === 0 ? 0 : (BREAKPOINT_WIDTHS[count - 1] as number);
