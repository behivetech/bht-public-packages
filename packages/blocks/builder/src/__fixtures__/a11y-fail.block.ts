/**
 * A block that breaks the accessibility checks that fail a build (issue #570): a text color the background
 * swallows, an interactive root with no focus style and a target that is too small, and a variant that looks
 * disabled and is not announced. The tests build it and read what the build says.
 */
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color } = tokens;

export const failing = defineBlock("BHT__A11yFail", {
  a11y: { role: "button" },
  color: color.secondary,
  backgroundColor: color.primary,
  minHeight: "1rem",
  minWidth: "1rem",
  variants: {
    disabled: { opacity: 0.4 },
  },
});
