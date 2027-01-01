/**
 * A block written the way an app-local block reads a brand accent: white on the brand's vivid red, through the
 * accent hook, which falls back to the registry's primary. At the registry's primary the pair holds; a brand
 * table that gives the accent a pale color breaks it.
 */
import { defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color } = tokens;

export const testAccent = defineBlock("BHT__TestAccent", {
  color: color.onPrimary,
  backgroundColor: hook("brand-red-vivid", color.primary),
});
