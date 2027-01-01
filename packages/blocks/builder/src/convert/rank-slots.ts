import {
  MEDIA_KEYS,
  PSEUDO_KEYS,
  REDUCED_MOTION,
  STATE_KEYS,
} from "@behivetech/blocks.core/build";
import type { Placement } from "./placement.js";

/**
 * Where the builder writes a rule inside its node, as a number between the node's own rule and the next
 * condition (contract 3.3): the node's own rule, `nth`, `states`, `pseudo`, then each condition (`media`,
 * `@media`, `@container`). Only the order of the numbers matters; each band is derived from how many entries
 * it holds, so many positions or states never run into the next band.
 */

/** The slot of each kind of place in a node: its own rule, `nth` (and the children it restyles), `states` (and theirs), pseudo-elements. */
const SLOTS: Readonly<Record<string, number>> = {
  node: 0,
  nth: 1,
  nthNested: 1,
  state: 2,
  nested: 2,
  pseudo: 2.5,
};

const SLOT_STATE = SLOTS.state as number;
const SLOT_PSEUDO = SLOTS.pseudo as number;
/** Between two states of the table (`STATE_KEYS`). */
const STATE_STEP = 0.01;
/** Between two positions of a node, in the order they were first met. */
const NTH_STEP = 0.0001;
/** The pseudo-elements of the node itself fill this much of the pseudo slot. */
const OWN_PSEUDO_WIDTH = 0.01;
/** The pseudo-elements of the children an `nth` entry restyles follow the node's own and precede those of the states. */
const NTH_PSEUDO_START = 0.01;
const NTH_PSEUDO_WIDTH = 0.04;
/** The pseudo-elements of the children a state restyles, and of the state itself, follow those of the positions. */
const STATE_PSEUDO_START = 0.05;
const STATE_PSEUDO_WIDTH = 0.4;

/** The slots of a node's own rules fit in this much: inside a condition they are squeezed under the next condition's place. */
const NODE_SLOTS = 3;
/** How much of the space between two conditions the rules inside one of them may use. */
const INSIDE = 0.009;

const SLOT_MEDIA = 4;
/** After the last media key (`MEDIA_KEYS`), so a container rule ranks above every media rule of its node. */
const SLOT_CONTAINER = SLOT_MEDIA + 20;
/** Half a key before reducedMotion: an `@media (<condition>)` block of `web` follows the width entries and precedes reducedMotion and print (#866). */
const BEFORE_REDUCED_MOTION = 0.5;
/** Between two conditions of one kind written by the builder in the order of the node's map. */
const CONDITION_STEP = 0.01;

/** Where a position stands among the node's `nth` keys, in the order they were first met. */
export interface NthPlace {
  readonly at: number;
  readonly count: number;
}

/** The condition a rule sits in: its place among the node's conditions of that kind, or the media key's index. */
export interface Condition {
  readonly kind: "container" | "web" | "media";
  readonly at: number;
}

/** A place in a band: `outer` entries of `width`, each holding `inner` entries, `outerAt` and `innerAt` the rule's own. */
const inBand = (
  start: number,
  width: number,
  outer: { at: number; count: number },
  inner: { at: number; count: number },
): number =>
  start +
  (width * (outer.at * inner.count + inner.at)) /
    (Math.max(outer.count, 1) * Math.max(inner.count, 1));

const pseudoAt = (name: string): { at: number; count: number } => ({
  at: Math.max(PSEUDO_KEYS.indexOf(name), 0),
  count: PSEUDO_KEYS.length,
});

/** A state's place in the table: the states of a node are written in `STATE_KEYS` order whatever order the stylesheet had them in. */
const stateAt = (state: string): { at: number; count: number } => ({
  at: STATE_KEYS.indexOf(state),
  count: STATE_KEYS.length,
});

/** The slot a rule has inside its node. */
export const slotOf = (placement: Placement, nth: NthPlace): number => {
  let slot = SLOTS[placement.kind] ?? 0;

  if (placement.kind === "state" || placement.kind === "nested") {
    slot = SLOT_STATE + stateAt(placement.state).at * STATE_STEP;
  }
  if (
    (placement.kind === "state" || placement.kind === "nested") &&
    placement.pseudo
  ) {
    slot =
      SLOT_PSEUDO +
      inBand(
        STATE_PSEUDO_START,
        STATE_PSEUDO_WIDTH,
        stateAt(placement.state),
        pseudoAt(placement.pseudo),
      );
  } else if (placement.kind === "pseudo") {
    slot =
      SLOT_PSEUDO +
      inBand(
        0,
        OWN_PSEUDO_WIDTH,
        { at: 0, count: 1 },
        pseudoAt(placement.pseudo),
      );
  } else if (placement.kind === "nth" || placement.kind === "nthNested") {
    // a position's own rule and the child it restyles may share a slot: they style different subjects, so they never meet
    slot = (SLOTS.nth as number) + nth.at * NTH_STEP;
    if (placement.kind === "nthNested" && placement.pseudo) {
      slot =
        SLOT_PSEUDO +
        inBand(
          NTH_PSEUDO_START,
          NTH_PSEUDO_WIDTH,
          nth,
          pseudoAt(placement.pseudo),
        );
    }
  }

  return slot;
};

/**
 * Where a rule inside a condition ranks: the builder writes each condition once, where it was first met, and
 * merges later rules of it into that entry; inside, the node's own rule comes first, then its `nth`, `states` and
 * `pseudo` (in the node's order).
 */
export const conditionSlot = (slot: number, condition: Condition): number => {
  const inside = (slot / NODE_SLOTS) * INSIDE;
  const bases: Record<Condition["kind"], number> = {
    container: SLOT_CONTAINER + condition.at * CONDITION_STEP,
    web:
      SLOT_MEDIA +
      MEDIA_KEYS.indexOf(REDUCED_MOTION) -
      BEFORE_REDUCED_MOTION +
      condition.at * CONDITION_STEP,
    media: SLOT_MEDIA + Math.max(condition.at, 0),
  };

  return bases[condition.kind] + inside;
};
