import { type ElementType, type HTMLAttributes, type ReactNode } from "react";

import { NavItem } from "@behivetech/atoms.nav-item";
import "./site-footer.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { siteFooter } from "./site-footer.block.web";
import {
  type SiteFooterGroup,
  type SiteFooterLink,
  type SiteFooterLinkProps,
} from "./site-footer-types.js";

export type { SiteFooterGroup, SiteFooterLink, SiteFooterLinkProps };

/** Props of the `SiteFooter` component. */
export interface SiteFooterProps extends HTMLAttributes<HTMLElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Brand mark, such as a wordmark or logo, shown in the lead column */
  brand?: ReactNode;
  /** Link groups. Groups without links, and an empty list, render no heading */
  groups?: SiteFooterGroup[];
  /** Legal line shown in its own row under the groups, such as a copyright */
  legal?: ReactNode;
  /**
   * Component that renders each link, so a router link such as Next's `Link`
   * can be injected. Receives `href`, `children` and NavItem's props (merged
   * through `asChild`); pass them all through to the anchor, or the link loses
   * NavItem's styling and hit area. Defaults to `a`.
   */
  linkComponent?: ElementType<SiteFooterLinkProps>;
  /** Free content rendered under the brand, such as contact details */
  children?: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof siteFooter>;
}

/**
 * Site footer with a brand, grouped links, free content and a legal line.
 * Groups stack on small screens and sit in columns from the medium breakpoint;
 * the links of a group wrap in a row, each in a row at least 44px tall (48px on a touch screen).
 */
export const SiteFooter = ({
  className,
  brand,
  groups = [],
  legal,
  linkComponent: LinkComponent = "a",
  children,
  styles,
  ...rest
}: SiteFooterProps) => {
  const [rootProps, childProps] = useBlock(
    siteFooter,
    {},
    { className, styles },
  );
  const visibleGroups = groups.filter((group) => group.links.length > 0);
  const hasLead = Boolean(brand) || Boolean(children);

  return (
    <footer {...rest} {...rootProps}>
      <div {...childProps("body")}>
        {hasLead ? (
          <div {...childProps("lead")}>
            {brand ? <div {...childProps("brand")}>{brand}</div> : null}
            {children ? <div {...childProps("content")}>{children}</div> : null}
          </div>
        ) : null}
        {visibleGroups.map((group, index) => (
          <section key={`${index}-${group.title}`} {...childProps("group")}>
            <h2 {...childProps("heading")}>{group.title}</h2>
            <ul {...childProps("links")}>
              {group.links.map((link) => (
                <li key={`${link.href}:${link.label}`} {...childProps("item")}>
                  <NavItem asChild color="primary" dense>
                    <LinkComponent href={link.href}>{link.label}</LinkComponent>
                  </NavItem>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {legal ? <div {...childProps("legal")}>{legal}</div> : null}
    </footer>
  );
};
