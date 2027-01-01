// Converted from gallery.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing } = tokens;
export const gallery = defineBlock("BHT__Gallery", {
  color: color.onSurface,
  children: {
    list: {
      padding: 0,
      // The column count per breakpoint, which the component sets at run time: below 48rem, from 48rem and
      // from 64rem. A breakpoint that is not set takes the one below it, and the grid has 2 columns with none.
      vars: {
        xs: "gallery-cols-xs",
        md: "gallery-cols-md",
        lg: "gallery-cols-lg",
      },
      // native has no grid and no masonry: the renderer draws the tiles in a `FlatList`, whose rows hold one
      // column count of equal tiles each
      media: {
        md: {
          web: {
            "--cols": "var(--gallery-cols-md, var(--gallery-cols-xs, 2))",
          },
        },
        lg: {
          web: {
            "--cols":
              "var(--gallery-cols-lg, var(--gallery-cols-md, var(--gallery-cols-xs, 2)))",
          },
        },
      },
      web: {
        "--cols": "var(--gallery-cols-xs, 2)",
        display: "grid",
        gridTemplateColumns: "repeat(var(--cols), minmax(0, 1fr))",
        gridAutoRows:
          "calc((100cqi - (var(--cols) - 1) * var(--gallery-gap)) / var(--cols) / 48)",
        columnGap: "var(--gallery-gap)",
        margin: "0 0 calc(-1 * var(--gallery-gap))",
        listStyle: "none",
      },
    },
  },
  media: { md: { web: { "--gallery-gap": spacing[4] } } },
  web: {
    "--gallery-gap": spacing[2],
    containerType: "inline-size",
  },
});
