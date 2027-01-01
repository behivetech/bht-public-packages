// Converted from badge.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, shape, spacing, type } = tokens;
export const badge = defineBlock("BHT__Badge", {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: shape.cornerFull,
  fontFamily: type.labelLarge.font,
  fontWeight: type.labelLarge.weight,
  variants: {
    sm: {
      fontSize: type.labelMedium.size,
      letterSpacing: type.labelMedium.tracking,
      padding: ["0.125rem", spacing[2]],
    },
    md: {
      fontSize: type.labelLarge.size,
      letterSpacing: type.labelLarge.tracking,
      padding: [spacing[1], spacing[3]],
    },
    default: {
      backgroundColor: color.surfaceContainerHighest,
      color: color.onSurfaceVariant,
    },
    primary: {
      backgroundColor: color.primaryContainer,
      color: color.onPrimaryContainer,
    },
    // No MD3 role: `--color-success-text`, `--color-warning-text` and `--color-info-text` (4.5:1 or more as text on every surface through
    // `surface-container-highest`, and on the 15% tint of the vivid tone over each of them, which
    // `--color-success-surface`, and the info one, keep overridable; the package declares those surfaces so the build measures it).
    success: {
      backgroundColor: color.successSurface,
      color: color.successText,
    },
    warning: {
      backgroundColor: color.warningSurface,
      color: color.warningText,
    },
    error: {
      backgroundColor: color.errorContainer,
      color: color.onErrorContainer,
    },
    info: {
      backgroundColor: color.infoSurface,
      color: color.infoText,
    },
  },
  web: { lineHeight: "1", whiteSpace: "nowrap" },
  // Native: as wide as its content in a column, as the inline element is on the web (React Native stretches a
  // column's children unless they say otherwise).
  native: { alignSelf: "flex-start" },
});
