// GENERATED from hero-banner.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { heroBanner as __bht0_source } from "./hero-banner.block";

export const heroBanner: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__HeroBanner", {
  structure: {
    vars: { image: "hero-banner-image", imagePhone: "hero-banner-image-phone" },
    children: {
      content: {},
      headline: {},
      subtext: {},
      ctas: {},
      cta: { a11y: { role: "link" } },
      image: {},
      scrim: {},
      ctaSecondary: {},
    },
    variants: {
      phoneBottom: {},
      alignLeft: {},
      alignRight: {},
      alignCenter: {},
    },
  },
});
