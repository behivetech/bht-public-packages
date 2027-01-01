// Converted from notice.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, shape, spacing, type } = tokens;
export const notice = defineBlock("BHT__Notice", {
  display: "flex",
  alignItems: "flex-start",
  gap: spacing[3],
  padding: [spacing[3], spacing[4]],
  backgroundColor: color.surfaceContainerHigh,
  color: color.onSurface,
  borderRadius: shape.cornerSmall,
  fontFamily: type.bodyMedium.font,
  fontSize: type.bodyMedium.size,
  fontWeight: type.bodyMedium.weight,
  lineHeight: type.bodyMedium.lineHeight,
  letterSpacing: type.bodyMedium.tracking,
  children: {
    icon: {
      display: "inline-flex",
      flexShrink: 0,
      marginTop: "0.125rem",
    },
    body: { flex: 1, minWidth: 0 },
    title: {
      margin: 0,
      fontFamily: type.titleSmall.font,
      fontSize: type.titleSmall.size,
      fontWeight: type.titleSmall.weight,
      lineHeight: type.titleSmall.lineHeight,
    },
    message: { web: { overflowWrap: "anywhere" } },
    dismiss: {
      a11y: { role: "button" },
      flexShrink: 0,
      margin: ["-0.25rem", "-0.5rem", "-0.25rem", 0],
      native: {
        minWidth: "2.75rem",
        minHeight: "2.75rem",
        alignItems: "center",
        justifyContent: "center",
        states: { pressed: { opacity: 0.6 }, focusVisible: { opacity: 0.6 } },
      },
    },
    // The mark of the native dismiss control, which has no Button or icon; the web renders neither, so it writes no CSS.
    dismissMark: {
      native: { color: color.onSurfaceVariant, fontSize: "1.125rem" },
    },
  },
  // The stripe's tone is a custom property on the web, set once; native has no cascade, so each tone writes the
  // stripe color itself, from the same tokens (`color.success` and `color.warning` are the vivid tones of
  // `--color-success` and `--color-warning`). The icon is a graphic that must read at 3:1 on the notice's surface,
  // so each tone writes its color: `success`, `warning` and `info` have no MD3 role and use `--color-success-text`,
  // `--color-warning-text` and `--color-info-text` (the vivid stripe tone is about 2:1 on a light surface); the info tone is a blue, so it never reads as the error red.
  variants: {
    toneInfo: {
      web: { "--notice-tone": "var(--color-info)" },
      native: { borderLeftColor: color.info },
      children: { icon: { color: color.infoText } },
    },
    toneSuccess: {
      web: { "--notice-tone": "var(--color-success)" },
      native: { borderLeftColor: color.success },
      children: { icon: { color: color.successText } },
    },
    toneWarning: {
      web: { "--notice-tone": "var(--color-warning)" },
      native: { borderLeftColor: color.warning },
      children: { icon: { color: color.warningText } },
    },
    toneError: {
      web: { "--notice-tone": color.error },
      native: { borderLeftColor: color.error },
      children: { icon: { color: color.error } },
    },
  },
  web: { borderInlineStart: "4px solid var(--notice-tone, var(--color-info))" },
  native: { borderLeftWidth: 4 },
});
