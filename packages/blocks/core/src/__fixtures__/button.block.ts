import { defineBlock } from "../define-block.js";

/**
 * The real Button's children and variants, for names only (no style value): the styles are in
 * the builder's `button.block.ts` fixture. Used to compare `useBlock` with `getClassName`.
 */
export const button = defineBlock("BHT__Button", {
  children: { label: {}, spinner: {} },

  variants: {
    sm: {},
    md: {},
    lg: {},
    primary: {},
    secondary: {},
    ghost: {},
    danger: {},
    iconOnly: { children: { label: {} } },
    disabled: {},
    loading: {},
  },
});
