import { type HTMLAttributes, type ReactNode } from "react";

import "./sidebar-layout.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { sidebarLayout } from "./sidebar-layout.block.web";

export interface SidebarLayoutProps extends HTMLAttributes<HTMLDivElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Sidebar region content; the element rendered here owns its own `grid-area: sidebar` placement */
  sidebar: ReactNode;
  /** Topbar region content; the element rendered here owns its own `grid-area: topbar` placement */
  topbar: ReactNode;
  /** Main content region */
  children?: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof sidebarLayout>;
}

/**
 * Dumb CSS Grid skeleton with sidebar, topbar, and content regions.
 * Composition of the actual sidebar/topbar/content is left entirely to the
 * consumer — this only owns the grid tracks and the content scroll area.
 * Below the `sm` breakpoint (40rem, a phone) the topbar is the top row, the
 * sidebar runs the full width under it, and the content follows. The
 * topbar is first in the source on every width, so the tab and reading order
 * are the phone's visual order; the grid places it beside the sidebar on a
 * wide screen.
 */
export const SidebarLayout = ({
  className,
  sidebar,
  topbar,
  children,
  styles,
  ...rest
}: SidebarLayoutProps) => {
  const [rootProps, childProps] = useBlock(
    sidebarLayout,
    {},
    { className, styles },
  );

  return (
    <div {...rest} {...rootProps}>
      {topbar}
      {sidebar}
      <div {...childProps("main")}>
        <main {...childProps("content")}>
          <div {...childProps("inner")}>{children}</div>
        </main>
      </div>
    </div>
  );
};
