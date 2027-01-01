import { toKebab } from "@behivetech/blocks.core/build";

/**
 * The CSS name of a camelCase property: a `-` before each capital (`borderTopColor` is
 * `border-top-color`). A custom property (`--card-border`) is written as it is.
 */
export const cssProperty = (key: string): string =>
  key.startsWith("--") ? key : toKebab(key);
