/**
 * A block of a web-only package (its package.json says `"blocks": { "native": false }`) with a button role, a
 * 2rem target and a web `:focus-visible` outline: it meets the web's rules, and the native-only ones (a native
 * focus change, a 44 dp target) do not apply to a package that ships no native module (issue #570).
 */
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color } = tokens;

export const webOnly = defineBlock("BHT__A11yWebOnly", {
  a11y: { role: "button" },
  color: color.onPrimary,
  backgroundColor: color.primary,
  minHeight: "2rem",
  minWidth: "2rem",
  web: {
    "&:focus-visible": {
      outlineWidth: "2px",
      outlineStyle: "solid",
      outlineColor: color.secondary,
    },
  },
});
