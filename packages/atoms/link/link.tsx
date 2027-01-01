import {
  type AnchorHTMLAttributes,
  type ElementType,
  type ReactNode,
} from "react";

import { ExternalLinkIcon } from "@behivetech/icons.external-link";
import "./link.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { link } from "./link.block.web";

export type LinkVariant = "inline" | "standalone" | "bare";

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Where the link goes */
  href: string;
  /** "inline" sits in running text and is always underlined; "standalone" stands on its own line (a "Back" or "Learn more" link) and underlines on hover and focus; "bare" adds no look of its own, for a link that is a whole row or card styled by the component that passes `className`; defaults to "inline" */
  variant?: LinkVariant;
  /** Lays the link out as an inline-block box instead of inline or inline-flex, so a margin on it holds; web only, native ignores it; defaults to false */
  inlineBlock?: boolean;
  /** Marks a link that leaves this app: opens in a new tab with `rel="noopener noreferrer"` and shows an outside-link icon */
  external?: boolean;
  /** Text for assistive technology that says an external link opens a new tab, for example "(opens in a new tab)"; read after the link text */
  externalLabel?: string;
  /**
   * The element or component that renders the anchor, so a router link such as
   * Next's `Link` can stand in for `<a>`. It receives `href`, `className` and
   * the other anchor props. Defaults to `"a"`.
   */
  linkComponent?: ElementType;
  /** The link text */
  children?: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof link>;
}

/**
 * A styled text link. The registry has no router, so the app passes its own
 * link component through `linkComponent`; `external` links always render a
 * plain anchor, because a router cannot navigate outside the app.
 */
export const Link = ({
  className,
  href,
  variant = "inline",
  external = false,
  inlineBlock = false,
  externalLabel,
  linkComponent,
  children,
  styles,
  ...rest
}: LinkProps) => {
  const [rootProps, childProps] = useBlock(
    link,
    { [variant]: true, external, inlineBlock },
    { className, styles },
  );
  const Component: ElementType = external ? "a" : (linkComponent ?? "a");
  const externalProps = external
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};

  return (
    <Component {...rest} {...externalProps} href={href} {...rootProps}>
      {children}
      {external && (
        <span {...childProps("external")}>
          <ExternalLinkIcon
            size="sm"
            {...childProps("icon")}
            aria-hidden="true"
          />
          {externalLabel !== undefined && (
            <span {...childProps("hint")}> {externalLabel}</span>
          )}
        </span>
      )}
    </Component>
  );
};
