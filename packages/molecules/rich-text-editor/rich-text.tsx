import { type HTMLAttributes } from "react";
import "./rich-text.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { richText } from "./rich-text.block.web";

export interface RichTextProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "dangerouslySetInnerHTML"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Stored HTML to render. It must already be sanitized: `RichText` does not filter it */
  html: string;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof richText>;
}

/**
 * Builds the root class of the prose styles. The editor puts it on its
 * contenteditable area so an admin edits exactly what a reader sees.
 *
 * @param className - Extra classes to merge with the prose root.
 * @param styles - An override block for the prose styles.
 */
export const useRichTextClassName = (
  className?: string,
  styles?: StylesFor<typeof richText>,
): string => {
  const [rootProps] = useBlock(richText, {}, { className, styles });

  return rootProps.className ?? "";
};

/**
 * Renders the HTML the rich text editor stores, with the prose styles for
 * headings, lists, checklists, quotes, links and images, plus print-friendly rules.
 *
 * The component sets no width, so the page decides the measure. The HTML is
 * inserted as-is: sanitize it on save with an allowlist of what the editor can
 * produce (`p`, `h2`, `h3`, `strong`, `em`, `ul`, `ol`, `li`, `blockquote`,
 * `a[href]`, `img[src alt width height]`, `br`; with the editor's checklist on,
 * also the checklist markup). `sanitizeRichText` from the `/sanitize` entry is
 * that allowlist.
 */
export const RichText = ({
  className,
  html,
  styles,
  ...rest
}: RichTextProps) => {
  const [rootProps] = useBlock(richText, {}, { className, styles });

  return (
    <div
      {...rest}
      {...rootProps}
      // The caller owns sanitizing; see the JSDoc above.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
