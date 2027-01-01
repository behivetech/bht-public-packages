// Converted from rich-text-editor-toolbar.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing } = tokens;
export const richTextEditorToolbar = defineBlock("BHT__RichTextEditorToolbar", {
  zIndex: 1,
  display: "flex",
  flexWrap: "wrap",
  gap: [spacing[1], spacing[4]],
  padding: [spacing[1], spacing[2]],
  backgroundColor: color.surface,
  children: { group: { display: "flex", gap: spacing[1] } },
  web: {
    position: "sticky",
    insetBlockStart: 0,
    borderBlockEnd: css`1px solid ${color.outlineVariant}`,
  },
});
