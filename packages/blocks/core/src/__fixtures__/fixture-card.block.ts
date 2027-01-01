import { defineBlock } from "../define-block.js";

/**
 * The parity fixture's block, for names only: the same children and variants as the builder's
 * `card-fixture.block.ts` fixture, which holds the styles and is the source of them. It declares no style value, so none can disagree with that file; the full
 * fixture, with its `states`, `nth` and tokens, replaces this once `defineBlock` accepts them
 * (#570, #571). The `getClassName` form is `fixture-card.tsx`; `useBlock` only reads the names.
 */
export const fixtureCard = defineBlock("BHT__FixtureCard", {
  children: {
    header: {},
    heading: {},
    icon: {},
    title: {},
    action: {},
    bodyPadding: {},
  },

  variants: {
    interactive: { children: { bodyPadding: {} } },
    scrollableBody: { children: { bodyPadding: {} } },
    paddingNone: { children: { bodyPadding: {} } },
    paddingSm: { children: { bodyPadding: {} } },
    paddingMd: { children: { bodyPadding: {} } },
    paddingLg: { children: { bodyPadding: {} } },
  },
});
