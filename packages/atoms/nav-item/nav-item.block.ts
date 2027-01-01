// Converted from nav-item.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, state, type } = tokens;
export const navItem = defineBlock("BHT__NavItem", {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: spacing[2],
  padding: [spacing[2], spacing[3]],
  borderRadius: shape.cornerFull,
  color: color.onSurfaceVariant,
  textDecorationLine: "none",
  fontFamily: type.labelLarge.font,
  fontSize: type.labelLarge.size,
  fontWeight: type.labelLarge.weight,
  lineHeight: type.labelLarge.lineHeight,
  letterSpacing: type.labelLarge.tracking,
  // The anchor gives the role on the web (an implicit role, so no attribute is written); native takes it from here.
  a11y: { role: "link" },
  // 36 dp drawn (the padding and one line of the label), 44 dp reached: the web does the same with a `::before` hit area
  native: { minHeight: "2.25rem", hitSlop: 4 },
  children: {
    // no rule of its own: it carries the root's text properties on native, and the class stays so a consumer can style it
    label: {},
    icon: {
      fontSize: type.bodyLarge.size,
      width: "1.125rem",
      textAlign: "center",
      flexShrink: 0,
    },
  },
  states: {
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: 2,
      pseudo: { after: { opacity: state.focusOpacity } },
    },
    hover: { pseudo: { after: { opacity: state.hoverOpacity } } },
    pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
  },
  pseudo: {
    // The hit area: exactly the item's own box with a mouse, so it never reaches a neighbor; 48 px high on a
    // touch screen (`pointer: coarse`), where a list stacking items gives each one 48 px of room.
    before: {
      height: "100%",
      web: {
        // the WCAG 2.2 floor (2.5.8); the item's own box is already larger, so a mouse sees no change
        minWidth: "24px",
        minHeight: "24px",
        content: '""',
        position: "absolute",
        left: 0,
        right: 0,
        top: "50%",
        translate: "0 -50%",
      },
    },
    after: {
      opacity: 0,
      web: {
        content: '""',
        position: "absolute",
        inset: 0,
        borderRadius: "inherit",
        background: "currentColor",
        pointerEvents: "none",
        transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
      },
    },
  },
  variants: {
    active: {
      backgroundColor: color.secondaryContainer,
      color: color.onSecondaryContainer,
      // The pill alone is 1.3:1 against a white surface, short of the 3:1 a state indicator needs (WCAG 1.4.11): a
      // 2px ring in the primary color (6.5:1 on white, 10:1 on the dark surface) makes the current page visible.
      // Forced-colors mode removes a box-shadow, and with it the ring: an outline (kept by that mode, drawn in the
      // text color) shows the current page there, and only there, so light and dark look as they did.
      web: {
        boxShadow: css`inset 0 0 0 2px ${color.primary}`,
        "@media (forced-colors: active)": {
          outline: "2px solid currentColor",
          outlineOffset: "-2px",
          // the focus ring stays on top of it, as wide and as far out as everywhere else
          states: {
            focusVisible: {
              outlineWidth: 3,
              outlineStyle: "solid",
              outlineColor: color.primary,
              outlineOffset: 2,
            },
          },
        },
      },
    },
    // The link color (`color.primary`, the one `@behivetech/atoms.link` uses), for a link under a group title in a
    // footer. Written after `active`, so a current item in this color keeps it, as it did.
    primary: { color: color.primary },
    // A denser row for links stacked in a column, web only: from `md` the row is the link's own height, with half
    // the block padding. On a touch screen (`pointer: coarse`) the row itself is 48 px high, so the hit area, which
    // is the row's own box, ends where the next row begins.
    dense: {
      web: { "@media (pointer: coarse)": { minHeight: "48px" } },
      media: { md: { web: { paddingBlock: spacing[1] } } },
    },
    // An item that cannot be pressed is dimmed like a disabled field and announced as disabled. On the web no
    // pointer reaches it (no click, middle click or drag, also on a child given through `asChild`), and the
    // renderer drops an `<a>`'s `href` and cancels a click that still arrives.
    disabled: {
      a11y: { disabled: true },
      opacity: 0.45,
      web: { pointerEvents: "none" },
    },
  },
  web: {
    "@media (pointer: coarse)": {
      pseudo: { before: { web: { minHeight: "48px" } } },
    },
    isolation: "isolate",
    transition: css`background ${motion.durationShort3} ${motion.easingStandard}, color ${motion.durationShort3} ${motion.easingStandard}`,
  },
});
