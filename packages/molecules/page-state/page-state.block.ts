// Converted from page-state.module.scss by `block convert`; this file is the source from here on.
import { defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, shape, spacing, type } = tokens;
const pageStateDisc = hook("page-state-disc", color.secondaryContainer);
const pageStateOnDisc = hook("page-state-on-disc", color.onSecondaryContainer);
export const pageState = defineBlock("BHT__PageState", {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: spacing[3],
  padding: [spacing[12], spacing[4]],
  textAlign: "center",
  color: color.onSurface,
  children: {
    icon: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: "4rem",
      height: "4rem",
      borderRadius: shape.cornerFull,
      backgroundColor: pageStateDisc,
      color: pageStateOnDisc,
      // Native: an icon given as text ("!", "?") is drawn in a Text, which flex does not center and which has
      // React Native's small default size: the line fills the disc and the glyph is centered in it
      native: {
        textAlign: "center",
        fontSize: type.headlineSmall.size,
        lineHeight: "4rem",
      },
    },
    title: {
      a11y: { role: "heading" },
      margin: 0,
      maxWidth: "32rem",
      fontFamily: type.headlineSmall.font,
      fontSize: type.headlineSmall.size,
      fontWeight: type.headlineSmall.weight,
      lineHeight: type.headlineSmall.lineHeight,
      states: {
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.primary,
          outlineOffset: 4,
          borderRadius: shape.cornerExtraSmall,
        },
      },
      web: { overflowWrap: "anywhere" },
    },
    description: {
      margin: 0,
      maxWidth: "32rem",
      color: color.onSurfaceVariant,
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      lineHeight: type.bodyMedium.lineHeight,
      web: { overflowWrap: "anywhere" },
    },
    reference: {
      margin: 0,
      maxWidth: "32rem",
      color: color.onSurfaceVariant,
      lineHeight: type.bodyMedium.lineHeight,
      fontFamily: type.monoFont,
      fontSize: type.bodySmall.size,
      web: { overflowWrap: "anywhere" },
    },
    actions: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing[3],
      marginTop: spacing[2],
    },
    loading: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: spacing[3],
    },
    // Native only: the Spinner sizes itself to its content with `alignSelf`, which wins over the column's
    // `alignItems`, so it is centered here again.
    spinner: { native: { alignSelf: "center" } },
    loadingText: {
      margin: 0,
      color: color.onSurfaceVariant,
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
    },
  },
  variants: {
    variantError: {
      // Native reads no custom property: the disc's colors are set on the icon itself.
      children: {
        icon: {
          native: {
            backgroundColor: color.errorContainer,
            color: color.onErrorContainer,
          },
        },
      },
      web: {
        "--page-state-disc": color.errorContainer,
        "--page-state-on-disc": color.onErrorContainer,
      },
    },
    variantNoAccess: {
      // Native reads no custom property: the disc's colors are set on the icon itself.
      children: {
        icon: {
          native: {
            backgroundColor: color.tertiaryContainer,
            color: color.onTertiaryContainer,
          },
        },
      },
      web: {
        "--page-state-disc": color.tertiaryContainer,
        "--page-state-on-disc": color.onTertiaryContainer,
      },
    },
    variantNotFound: {
      // Native reads no custom property: the disc's colors are set on the icon itself.
      children: {
        icon: {
          native: {
            backgroundColor: color.primaryContainer,
            color: color.onPrimaryContainer,
          },
        },
      },
      web: {
        "--page-state-disc": color.primaryContainer,
        "--page-state-on-disc": color.onPrimaryContainer,
      },
    },
    variantEmpty: {
      // Native reads no custom property: the disc's colors are set on the icon itself.
      children: {
        icon: {
          native: {
            backgroundColor: color.secondaryContainer,
            color: color.onSecondaryContainer,
          },
        },
      },
      web: {
        "--page-state-disc": color.secondaryContainer,
        "--page-state-on-disc": color.onSecondaryContainer,
      },
    },
    variantLoading: {},
  },
});
