import { MEDIA_KEYS } from "@behivetech/blocks.core/build";
import { mediaKeyOf } from "./media.js";
import type { BlockModel, NodeModel } from "./model.js";
import type { NamedKeys } from "./named-keys.js";
import { importanceDiffers, overlap } from "./overlap.js";
import {
  conditionSlot,
  slotOf,
  type Condition,
  type NthPlace,
} from "./rank-slots.js";
import type { Match } from "./selector.js";
import { CLASS, specificity, subjectOf } from "./specificity.js";

/** A rule the converter placed in the block, with what the order check needs. */
export interface Placed {
  readonly key: string;
  readonly index: number;
  readonly selector: string;
  readonly root: string;
  readonly file: string;
  readonly line: number;
  readonly media?: string;
  /** The prelude of the `@container` block the rule sits in: written after every media rule of its node. */
  readonly container?: string;
  readonly match: Match;
  /** Its declarations, property to value. */
  readonly props: ReadonlyMap<string, string>;
}

/**
 * Two rules the block would settle the other way: `later` wins today, and would lose, or `earlier` wins today and
 * would lose. `leave` is the rule to keep in the stylesheet: the one written on a child with a class less of
 * specificity when there is one (`dropped`), else `later`.
 */
export interface Flip {
  readonly later: Placed;
  readonly earlier: Placed;
  readonly leave: Placed;
  /** Whether a rule written on the child it names (`.Root .Root__x`) lost a class of specificity, which is what flips the pair. */
  readonly dropped: boolean;
  /** Whether the pair stays only because one rule is `!important` and the other is not, which wins whatever the order. */
  readonly important: boolean;
}

/** The specificity the block writes a rule with (a rule on its own child loses the root class, `.Root .Root__x` to `.Root__x`): the stylesheet's, less the root class of a rule written on its own child. */
export const writtenSpecificity = (rule: Placed): number =>
  specificity(rule.selector) - (rule.match.moved ? CLASS : 0);

/** The room one node takes in a rank, and one variant: the nodes of a block are written one after the other. */
const NODES = 100;
const VARIANTS = 1_000_000;

/** The node of the model a rule's target names. */
const nodeOf = (
  model: BlockModel,
  target: Placed["match"]["target"],
): NodeModel | undefined => {
  let node: NodeModel | undefined;

  if (target.scope === "root") {
    node = model.root;
  } else if (target.scope === "child") {
    node = model.children.get(target.child);
  } else if (target.scope === "variant") {
    node = model.variants.get(target.variant)?.node;
  } else {
    node = model.variants.get(target.variant)?.children.get(target.child);
  }

  return node;
};

/**
 * What holds the named keys of a rule: the node, or the media entry or at-rule block of the node the rule is under
 * (the block writes the named keys of a condition inside it).
 */
const holderOf = (
  owner: NodeModel | undefined,
  placed: Placed,
): NamedKeys | undefined => {
  let holder: NamedKeys | undefined = owner;

  if (placed.container) {
    holder = owner?.containers.get(placed.container);
  } else if (placed.media && mediaKeyOf(placed.media) === undefined) {
    holder = owner?.webMedia.get(placed.media);
  } else if (placed.media) {
    holder = owner?.mediaWeb.get(mediaKeyOf(placed.media) ?? "");
  }

  return holder;
};

/** The condition a rule sits in, with its place among the node's conditions of that kind. */
const conditionOf = (
  owner: NodeModel | undefined,
  placed: Placed,
): Condition | undefined => {
  const keys = (map: ReadonlyMap<string, unknown> | undefined): string[] => [
    ...(map?.keys() ?? []),
  ];
  let condition: Condition | undefined;

  if (placed.container) {
    condition = {
      kind: "container",
      at: keys(owner?.containers).indexOf(placed.container),
    };
  } else if (placed.media && mediaKeyOf(placed.media) === undefined) {
    condition = {
      kind: "web",
      at: keys(owner?.webMedia).indexOf(placed.media),
    };
  } else if (placed.media) {
    condition = {
      kind: "media",
      at: MEDIA_KEYS.indexOf(mediaKeyOf(placed.media) ?? ""),
    };
  }

  return condition;
};

/** The place a node has among the block's nodes: the root, each child, then each variant with the children it changes (contract 5.2). */
const nodeRank = (
  model: BlockModel,
  target: Placed["match"]["target"],
): number => {
  const variants = [...model.variants.entries()];
  let node = 0;

  if (target.scope === "child") {
    node = ([...model.children.keys()].indexOf(target.child) + 1) * NODES;
  } else if (target.scope === "variant" || target.scope === "variantChild") {
    const at = variants.findIndex(([name]) => name === target.variant);
    const inside =
      target.scope === "variant"
        ? 0
        : [...(variants[at]?.[1].children.keys() ?? [])].indexOf(target.child) +
          1;

    node = VARIANTS + at * VARIANTS + inside * NODES;
  }

  return node;
};

/** Where the block writes a rule, as one number. */
const rankOf = (model: BlockModel, placed: Placed): number => {
  const { target, placement } = placed.match;
  const owner = nodeOf(model, target);
  const positions = [...(holderOf(owner, placed)?.nth.keys() ?? [])];
  const nth: NthPlace = {
    at: Math.max(positions.indexOf("nth" in placement ? placement.nth : ""), 0),
    count: positions.length,
  };
  const slot = slotOf(placement, nth);
  const condition = conditionOf(owner, placed);

  return (
    nodeRank(model, target) +
    (condition ? conditionSlot(slot, condition) : slot)
  );
};

/** Whether the two rules set a property in common to different values: the same value either way shows no difference. */
export const conflict = (
  a: Pick<Placed, "props">,
  b: Pick<Placed, "props">,
): boolean =>
  [...a.props].some(([pa, va]) =>
    [...b.props].some(
      ([pb, vb]) => overlap(pa, pb) && (pa !== pb || va !== vb),
    ),
  );

/** The variant a rule is written under, if any. */
const variantOf = (rule: Placed): string | undefined => {
  const { target } = rule.match;

  return target.scope === "variant" || target.scope === "variantChild"
    ? target.variant
    : undefined;
};

/** Whether two rules are under two different variants of one group, which are never on together. */
const exclusive = (
  a: Placed,
  b: Placed,
  groups: readonly (readonly string[])[],
): boolean => {
  const [one, other] = [variantOf(a), variantOf(b)];

  return (
    one !== undefined &&
    other !== undefined &&
    one !== other &&
    groups.some((group) => group.includes(one) && group.includes(other))
  );
};

/** Whether the later rule wins over the earlier one, given each one's specificity and where the block writes them (the later of two written in one place, as the stylesheet had them). */
export const laterWins = (
  specs: readonly [number, number],
  ranks: readonly [number, number],
): boolean =>
  specs[0] > specs[1] || (specs[0] === specs[1] && ranks[0] >= ranks[1]);

/**
 * The pairs of rules the block settles the other way: the same subject, a property in common, and the winner
 * today (the more specific, else the later) is not the winner in the block (the more specific as the block
 * writes it, else the one it writes later). That is two rules of one specificity the block writes in the other
 * order, or a rule written on its own child that lost a class of specificity (`.Root .Root__x`). Two rules
 * under different variants of one `groups` entry (one modifier key's values, which never apply together) are
 * not a pair.
 *
 * @param model The block model.
 * @param placed The rules placed in it.
 * @param groups Sets of variant keys that are mutually exclusive.
 */
export const findFlips = (
  model: BlockModel,
  placed: readonly Placed[],
  groups: readonly (readonly string[])[] = [],
): Flip[] => {
  const ranks = new Map(placed.map((rule) => [rule.key, rankOf(model, rule)]));
  const rankIn = (rule: Placed): number => ranks.get(rule.key) ?? 0;
  const flips: Flip[] = [];

  placed.forEach((later, at) => {
    const found = placed.slice(0, at).find(
      (earlier) =>
        // a media rule can apply with a base rule or with another query: any two are taken to meet
        subjectOf(earlier.selector, earlier.root) ===
          subjectOf(later.selector, later.root) &&
        !exclusive(earlier, later, groups) &&
        conflict(earlier, later) &&
        // an `!important` declaration wins whatever the order, which the block's order does not model
        (importanceDiffers(earlier, later) ||
          laterWins(
            [specificity(later.selector), specificity(earlier.selector)],
            [Infinity, 0],
          ) !==
            laterWins(
              [writtenSpecificity(later), writtenSpecificity(earlier)],
              [rankIn(later), rankIn(earlier)],
            )),
    );

    if (found) {
      // the lost class is the cause when the pair would settle the other way even with the rules written as the stylesheet has them
      const dropped =
        laterWins(
          [writtenSpecificity(later), writtenSpecificity(found)],
          [Infinity, 0],
        ) !==
        laterWins(
          [specificity(later.selector), specificity(found.selector)],
          [Infinity, 0],
        );

      flips.push({
        later,
        earlier: found,
        leave: found.match.moved && !later.match.moved ? found : later,
        dropped,
        important: importanceDiffers(found, later),
      });
    }
  });

  return flips;
};
