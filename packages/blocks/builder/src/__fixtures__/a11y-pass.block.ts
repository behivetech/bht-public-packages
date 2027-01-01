/**
 * A block that passes every accessibility check, with nothing to report (issue #570): the tokens read
 * well together in both schemes, the interactive root has a ring and a 44 dp target, and the variant that is a
 * state announces it. The build passes it under `--strict` too.
 */
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color } = tokens;

export const passing = defineBlock("BHT__A11yPass", {
  a11y: { role: "button" },
  color: color.onPrimary,
  backgroundColor: color.primary,
  minHeight: "2.75rem",
  minWidth: "2.75rem",
  states: {
    focusVisible: {
      outlineWidth: 2,
      outlineStyle: "solid",
      outlineColor: color.secondary,
    },
  },
  children: { icon: { a11y: { hidden: true } } },
  variants: {
    disabled: { opacity: 0.4, a11y: { disabled: true } },
  },
});
