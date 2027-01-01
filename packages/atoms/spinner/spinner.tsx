import { type HTMLAttributes } from "react";

import "./spinner.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { spinner } from "./spinner.block.web";

export type SpinnerSize = "sm" | "md" | "lg";

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  /** Controls the size; defaults to md */
  size?: SpinnerSize;
  /** Accessible label announced to screen readers while loading */
  label?: string;
  /** Additional class names to merge with the component root element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof spinner>;
}

export const Spinner = ({
  size = "md",
  label = "Loading...",
  className,
  styles,
  ...rest
}: SpinnerProps) => {
  const [rootProps, childProps] = useBlock(
    spinner,
    { [size]: true },
    { className, styles },
  );

  return (
    <span {...rest} {...rootProps} role="status" aria-label={label}>
      <span {...childProps("circle")} aria-hidden="true" />
    </span>
  );
};
