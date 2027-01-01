/**
 * A block colored like the-behive's test-mode banner: white on #ab3600 in light and black on #ff5f1f in dark,
 * through the registry's warning tokens, which the package's `blocks.theme` gives those values. At the registry's
 * own values the banner is orange on a pale orange tint, so only the declared values pass.
 */
import { defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color } = tokens;

export const testBanner = defineBlock("BHT__TestBanner", {
  color: color.warning,
  // a hook named like the token takes the package's declared value, else falls back to the registry's
  backgroundColor: hook("color-warning-surface", color.surfaceContainerHigh),
});

/** A pair that fails in the app: the declared warning text on the declared warning surface. */
export const testBannerInverse = defineBlock("BHT__TestBannerInverse", {
  color: color.warningText,
  backgroundColor: hook("color-warning-surface", color.surfaceContainerHigh),
});
