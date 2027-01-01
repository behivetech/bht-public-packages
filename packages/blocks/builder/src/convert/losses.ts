import {
  conflict,
  laterWins,
  writtenSpecificity,
  type Placed,
} from "./order.js";
import { importanceDiffers } from "./overlap.js";
import { specificity, subjectOf } from "./specificity.js";

/** A rule that stays in the stylesheet: the block does not write it, so what it wins over is not the block's to order. */
export type Kept = Pick<
  Placed,
  | "key"
  | "index"
  | "selector"
  | "root"
  | "file"
  | "line"
  | "media"
  | "container"
  | "props"
>;

/** A rule written on its own child that a rule left in the stylesheet would now win over, where it does not today. */
export interface Loss {
  readonly moved: Placed;
  readonly kept: Kept;
  /** Whether the rule stays because only one of the two marks a property in common `!important`, not for specificity. */
  readonly important: boolean;
}

/**
 * The rules written on their own child (`.Root .Root__x`, a class less of specificity) that a rule left in the
 * stylesheet for the same element and a property in common would win over: today the moved rule wins (the more
 * specific, else the later), and written with one class less it ties with the kept rule or loses to it (a tie is
 * taken as lost, since the stylesheet's place among the block's rules is not the converter's to know).
 *
 * @param placed The rules placed in the block.
 * @param kept The rules left in the stylesheet.
 */
export const findLosses = (
  placed: readonly Placed[],
  kept: readonly Kept[],
): Loss[] =>
  placed
    .filter((rule) => rule.match.moved)
    .flatMap((moved) => {
      const other = kept.find(
        (rule) =>
          subjectOf(rule.selector, rule.root) ===
            subjectOf(moved.selector, moved.root) &&
          conflict(moved, rule) &&
          // an `!important` declaration wins whatever the specificity: when only one of the two has it, the rule stays
          (importanceDiffers(moved, rule) ||
            (laterWins(
              [specificity(moved.selector), specificity(rule.selector)],
              [moved.index, rule.index],
            ) &&
              writtenSpecificity(moved) <= specificity(rule.selector))),
      );

      return other
        ? [{ moved, kept: other, important: importanceDiffers(moved, other) }]
        : [];
    });
