// GENERATED from button.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { button as __bht0_source } from "./button.block";

export const button: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Button", {
  structure: {
    a11y: { role: "button" },
    children: {
      label: {},
      spinner: { a11y: { hidden: true } },
      pressedLayer: {},
    },
    variants: {
      sm: {},
      md: {},
      lg: {},
      wide: {},
      alignStart: {},
      primary: {},
      secondary: {},
      ghost: {},
      danger: {},
      iconOnly: {},
      disabled: { a11y: { disabled: true } },
      loading: { a11y: { busy: true } },
    },
  },
});
