import { type HTMLAttributes, type ReactNode } from "react";

import "./sidebar.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { sidebar } from "./sidebar.block.web";

export interface SidebarProps extends HTMLAttributes<HTMLElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Content to render inside the sidebar */
  children?: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof sidebar>;
}

/**
 * Dumb, styled sidebar shell — sticky, full-height, scrollable container.
 * Composition of logo, nav, links, etc. is left entirely to the consumer.
 */
export const Sidebar = ({
  className,
  children,
  styles,
  ...rest
}: SidebarProps) => {
  const [rootProps] = useBlock(sidebar, {}, { className, styles });

  return (
    <aside {...rest} {...rootProps}>
      {children}
    </aside>
  );
};
