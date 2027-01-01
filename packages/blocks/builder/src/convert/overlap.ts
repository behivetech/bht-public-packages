import { toKebab } from "@behivetech/blocks.core/build";
import { family, isImportant, linked } from "./model.js";

/**
 * The size properties by axis-free group: `width` and `height` never set the same thing, but a logical size
 * (`inline-size`, `block-size`) stands for either physical axis, because the writing mode is unknown when the
 * stylesheet is converted. The margin, padding, border, inset and radius pairs are already one family (`family`) or
 * linked (`linked`) in `model.ts`.
 */
const SIZE_GROUPS: Readonly<Record<string, string>> = {
  width: "size",
  "inline-size": "size",
  height: "size",
  "block-size": "size",
  "min-width": "min-size",
  "min-inline-size": "min-size",
  "min-height": "min-size",
  "min-block-size": "min-size",
  "max-width": "max-size",
  "max-inline-size": "max-size",
  "max-height": "max-size",
  "max-block-size": "max-size",
};

const kebab = (property: string): string => toKebab(property).replace(/^-/, "");

const isLogical = (property: string): boolean =>
  /(inline|block)-size$/.test(property);

/** Whether two size properties are one and the same, or a logical one and a physical or logical one of its group. */
const sameSize = (a: string, b: string): boolean => {
  const [one, other] = [kebab(a), kebab(b)];
  const group = SIZE_GROUPS[one];

  return (
    group !== undefined &&
    group === SIZE_GROUPS[other] &&
    (one === other ||
      (isLogical(one) && !isLogical(other)) ||
      (isLogical(other) && !isLogical(one)))
  );
};

/** Whether both are size properties: their first word is no family (`min-width` and `min-height` share `min`). */
const sizes = (a: string, b: string): boolean =>
  SIZE_GROUPS[kebab(a)] !== undefined && SIZE_GROUPS[kebab(b)] !== undefined;

/** Whether two properties may set the same thing: the same one, a shorthand and its longhand, a logical size and a physical or logical one of its group, or two of one family. */
export const overlap = (a: string, b: string): boolean =>
  a === b ||
  linked(a, b) ||
  (sizes(a, b) ? sameSize(a, b) : family(a) === family(b));

/**
 * Whether the two rules set a property in common where one is `!important` and the other is not: an important
 * declaration beats any without it whatever the specificity or the order, which the block's own order does not model.
 */
export const importanceDiffers = (
  a: { readonly props: ReadonlyMap<string, string> },
  b: { readonly props: ReadonlyMap<string, string> },
): boolean =>
  [...a.props].some(([pa, va]) =>
    [...b.props].some(
      ([pb, vb]) => overlap(pa, pb) && isImportant(va) !== isImportant(vb),
    ),
  );
