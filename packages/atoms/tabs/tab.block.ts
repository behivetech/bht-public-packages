// Converted from tab.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing, type } = tokens;
export const tab = defineBlock("BHT__Tab", {
  position: "relative",
  minHeight: "3rem",
  padding: [0, spacing[4]],
  backgroundColor: "transparent",
  color: color.onSurfaceVariant,
  fontFamily: type.titleSmall.font,
  fontSize: type.titleSmall.size,
  fontWeight: type.titleSmall.weight,
  lineHeight: type.titleSmall.lineHeight,
  letterSpacing: type.titleSmall.tracking,
  // Radix gives the same role on the web.
  a11y: { role: "tab" },
  // Native only: the label is a `Text`, which takes the tab's text styles.
  children: { label: { native: { textAlign: "center" } } },
  states: {
    hover: {
      unless: { states: ["disabled"] },
      web: {
        background: css`color-mix(in srgb, ${color.onSurface} 8%, transparent)`,
      },
    },
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: 2,
    },
  },
  variants: {
    selected: {
      a11y: { selected: true },
      color: color.onSurface,
      pseudo: { after: { web: { background: color.primary } } },
      // The indicator is the web's `::after` bar; native draws it as the bottom border.
      native: { borderBottom: [3, "solid", color.primary] },
    },
    // A tab that cannot be selected: dimmed like a disabled field, and announced as disabled.
    disabled: {
      a11y: { disabled: true },
      opacity: 0.45,
      web: { cursor: "not-allowed" },
    },
  },
  web: {
    flex: "1 1 0",
    border: 0,
    cursor: "pointer",
  },
  pseudo: {
    // the selected tab's indicator bar
    after: {
      web: {
        height: "3px",
        content: '""',
        position: "absolute",
        inset: "auto 0 0",
        borderRadius: "3px 3px 0 0",
        background: "transparent",
      },
    },
  },
  // Native: the tabs share the row in equal widths (the list gives each its share as a least width) and none is
  // narrower than its label (the list scrolls when they do not fit),
  // the label sits in the middle above a bottom border that holds the indicator's place, and a press dims the
  // tab (the hover layer is web-only).
  native: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    borderBottom: [3, "solid", "transparent"],
    states: { pressed: { opacity: 0.88 } },
  },
});
