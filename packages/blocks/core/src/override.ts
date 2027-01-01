import type { AnyBlock } from "./types.js";
import { warnInDevelopment } from "./warn.js";

/** Whether `object` has `key` as its own property; `undefined` has none. */
export const hasOwn = (object: object | undefined, key: string): boolean =>
  object !== undefined && Object.prototype.hasOwnProperty.call(object, key);

/**
 * The override to apply, or `undefined` when there is none or it cannot be one. A block with the
 * target's own name is the target itself (or a copy of it): applying it would double every class
 * and style, so it is skipped with a warning in development. The types cannot say "any name but this
 * one", so this is the only check.
 */
export const usableOverride = (
  block: AnyBlock,
  styles: AnyBlock | undefined,
): AnyBlock | undefined => {
  let usable = styles;

  if (styles && styles.name === block.name) {
    warnInDevelopment(
      () =>
        `${block.name} was given a block of the same name as its styles; it is skipped (an override needs a root class of its own)`,
    );
    usable = undefined;
  }

  return usable;
};
