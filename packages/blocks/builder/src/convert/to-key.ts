import { isValidKey, toKebab } from "@behivetech/blocks.core/build";

/**
 * A key of a definition from a kebab-case name of the stylesheet, or `undefined` when it has no single spelling. A
 * digit after a hyphen is an underscore in the key (`span-3` is `span_3`, `aspect-4-5` is `aspect_4_5`), which
 * `toKebab` writes back as the hyphen, so a numbered class keeps its name (#580).
 */
export const toKey = (kebab: string): string | undefined => {
  const key = kebab
    .replace(/-([0-9])/g, "_$1")
    .replace(/-([a-z0-9])/g, (_match, char: string) => char.toUpperCase());

  return isValidKey(key) && toKebab(key) === kebab ? key : undefined;
};
