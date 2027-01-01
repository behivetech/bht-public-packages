import { type HTMLAttributes } from "react";

import "./badge.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { badge } from "./badge.block.web";

export type BadgeVariant =
  "default" | "primary" | "success" | "warning" | "error" | "info";
export type BadgeSize = "sm" | "md";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Controls the color scheme; defaults to default */
  variant?: BadgeVariant;
  /** Controls the size; defaults to md */
  size?: BadgeSize;
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Content to render inside the badge */
  children?: React.ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof badge>;
}

export const Badge = ({
  variant = "default",
  size = "md",
  className,
  children,
  styles,
  ...rest
}: BadgeProps) => {
  const [rootProps] = useBlock(
    badge,
    { [variant]: true, [size]: true },
    { className, styles },
  );

  return (
    <span {...rest} {...rootProps}>
      {children}
    </span>
  );
};
