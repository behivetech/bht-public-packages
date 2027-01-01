// Converted from rich-text-editor-link-dialog.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing } = tokens;
export const richTextEditorLinkDialog = defineBlock(
  "BHT__RichTextEditorLinkDialog",
  {
    children: {
      form: { display: "flex", flexDirection: "column", gap: spacing[4] },
      actions: {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing[2],
      },
      mainActions: {
        display: "flex",
        gap: spacing[2],
        marginInlineStart: "auto",
      },
    },
    web: { "--button-label-color": color.secondary },
  },
);
