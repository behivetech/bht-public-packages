import { runPass, type Note } from "./build-model.js";
import type { BlockModel } from "./model.js";
import { findLosses, type Loss } from "./losses.js";
import { findFlips, type Flip, type Placed } from "./order.js";
import type { Stylesheet } from "./read-stylesheet.js";

const MAX_PASSES = 5;

const named = (rule: Placed): string =>
  rule.container
    ? `${rule.selector} in @container ${rule.container}`
    : rule.media
      ? `${rule.selector} in @media ${rule.media}`
      : rule.selector;

const orderMessage = ({ later, earlier }: Flip): string =>
  `${named(later)} (it wins over ${named(earlier)} at line ${earlier.line}, same specificity, and the two can apply together) would lose to it, because the block writes its rules in its own order (contract 5.2); it stays in the stylesheet`;

const specificityMessage = ({ leave, later, earlier }: Flip): string => {
  const other = leave === later ? earlier : later;

  return `${named(leave)} is written on the block's own child with one class less of specificity, and then ${named(other)} at line ${other.line} would win over it where it does not today; it stays in the stylesheet`;
};

const importanceReason = (rule: string, other: string, line: number): string =>
  `${rule} and ${other} at line ${line} set a property in common and only one of them is \`!important\`, which wins whatever the order or the specificity, and the block does not write \`!important\` rules in an order of its own; it stays in the stylesheet`;

const importantMessage = ({ leave, later, earlier }: Flip): string => {
  const other = leave === later ? earlier : later;

  return importanceReason(named(leave), named(other), other.line);
};

const flipMessage = (flip: Flip): string =>
  flip.important
    ? importantMessage(flip)
    : flip.dropped
      ? specificityMessage(flip)
      : orderMessage(flip);

const lossMessage = ({ moved, kept, important }: Loss): string =>
  important
    ? importanceReason(named(moved), kept.selector, kept.line)
    : `${named(moved)} is written on the block's own child with one class less of specificity, and then ${kept.selector} at line ${kept.line}, which stays in the stylesheet, would win over it where it does not today; it stays in the stylesheet`;

/**
 * Reads the stylesheet into a block model, with the notes of everything that was moved or left. The block writes
 * its rules in a fixed order, so a rule that would lose to an earlier one of the same specificity it wins over
 * today (the same element, a property in common) is left in the stylesheet, and the model is built again without
 * it, until no pair is reversed. Rules under variants of one `exclusive` group (the values of one modifier key)
 * never apply together, so their order is not a pair.
 */
export const buildModel = (
  options: { readonly stylesheet: string },
  sheet: Stylesheet,
  root: string,
  exclusive: readonly (readonly string[])[] = [],
): { model: BlockModel; notes: Note[]; left: number } => {
  const skip = new Map<string, string>();
  let pass = runPass(options, sheet, { root, skip });
  let flips = findFlips(pass.model, pass.placed, exclusive);
  let losses = findLosses(pass.placed, pass.kept);

  for (let round = 0; flips.length + losses.length > 0; round += 1) {
    if (round >= MAX_PASSES) {
      throw new Error(
        `${options.stylesheet}: the order of its rules could not be settled in ${MAX_PASSES} passes (${[...flips.map((flip) => flip.later), ...losses.map((loss) => loss.moved)].map((rule) => rule.selector).join(", ")} still reversed)`,
      );
    }
    flips.forEach((flip) => skip.set(flip.leave.key, flipMessage(flip)));
    losses.forEach((loss) => skip.set(loss.moved.key, lossMessage(loss)));
    pass = runPass(options, sheet, { root, skip });
    flips = findFlips(pass.model, pass.placed, exclusive);
    losses = findLosses(pass.placed, pass.kept);
  }

  return { model: pass.model, notes: pass.notes, left: pass.left };
};
