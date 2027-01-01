import { type HTMLAttributes } from "react";
import "./skeleton.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { skeleton } from "./skeleton.block.web";

export type SkeletonVariant = "text" | "heading" | "rect" | "circle";

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** The shape it stands in for: a line of "text", a "heading", a block ("rect") or a "circle"; defaults to "text". Size it with the `--skeleton-width` and `--skeleton-height` custom properties, set on the skeleton or a parent (a plain `className` width or height loses to the variant's own rule); text reads only the width */
  variant?: SkeletonVariant;
  /** For the "text" variant: how many lines to draw; the last is shorter. Defaults to 1 */
  lines?: number;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof skeleton>;
}

/** The smallest number of lines `lines` draws. */
const MIN_LINES = 1;

/**
 * A placeholder shaped like content that has not arrived yet, so a loading page
 * keeps its layout instead of jumping. It is decorative and hidden from
 * assistive technology: announce the loading state once, on the region that
 * is loading (`aria-busy`), not on every placeholder. The shimmer is a gentle
 * pulse that stops under `prefers-reduced-motion`.
 */
export const Skeleton = ({
  className,
  variant = "text",
  lines = MIN_LINES,
  styles,
  ...rest
}: SkeletonProps) => {
  const [rootProps, childProps] = useBlock(
    skeleton,
    {
      text: variant === "text",
      heading: variant === "heading",
      rect: variant === "rect",
      circle: variant === "circle",
    },
    { className, styles },
  );
  const lineCount =
    variant === "text" ? Math.max(MIN_LINES, Math.floor(lines)) : MIN_LINES;

  return (
    <span {...rest} {...rootProps} aria-hidden="true">
      {variant === "text" &&
        Array.from({ length: lineCount }, (_, index) => (
          <span
            key={index}
            {...childProps("line", {
              position: { index, count: lineCount },
            })}
          />
        ))}
    </span>
  );
};
