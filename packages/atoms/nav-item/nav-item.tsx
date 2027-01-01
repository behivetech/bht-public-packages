import {
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Slot } from "@radix-ui/react-slot";

import "./nav-item.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { navItem } from "./nav-item.block.web";

export interface NavItemProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Leading icon rendered before the content */
  icon?: ReactNode;
  /**
   * Whether this item represents the current route: adds the `--active`
   * modifier and sets `aria-current="page"` unless you pass your own
   * `aria-current`.
   */
  active?: boolean;
  /**
   * Renders the item's props onto its single child element (via Radix `Slot`)
   * instead of an `<a>`, so a router link such as Next's `Link` can be the
   * element. The child supplies the content, so `icon` is ignored.
   */
  asChild?: boolean;
  /**
   * Whether the item cannot be chosen: it is dimmed, announced as disabled
   * (`aria-disabled`), leaves the tab order and takes no pointer (no click,
   * middle click or drag reaches it), and a click that still arrives (Enter on
   * an item focused by a script) is cancelled before the element's own
   * handler runs. An `<a>` loses its `href`; with `asChild` the child keeps
   * its own `href` (Radix `Slot` lets the child's props win), so it stays in
   * the markup.
   */
  disabled?: boolean;
  /**
   * The color of the item's text: `"default"` is the muted navigation color,
   * `"primary"` the link color, for a link in a footer. An active item keeps
   * this color.
   */
  color?: "default" | "primary";
  /**
   * Whether the item is as tall as its own line, for links stacked in a column
   * or wrapped in a row: from `md` it has half the block padding. Its click
   * area is its own box with a mouse, so it never reaches a neighbor; on a touch
   * screen (`pointer: coarse`) the item is 48px high. Web only.
   */
  dense?: boolean;
  /** Content to render inside the component */
  children?: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof navItem>;
}

const cancel = (event: MouseEvent<HTMLAnchorElement>) => {
  event.preventDefault();
  // the child of `asChild` has its own handlers (a router link's `onClick`): none of them runs
  event.stopPropagation();
};

/**
 * Single navigation link with an optional leading icon and active state.
 */
export const NavItem = ({
  className,
  icon,
  active = false,
  asChild = false,
  disabled = false,
  color = "default",
  dense = false,
  children,
  "aria-current": ariaCurrent,
  styles,
  onClick,
  ...rest
}: NavItemProps) => {
  // One value drives both the attribute and the modifier, so they never
  // disagree: `active` means "page" unless the caller passes their own
  // `aria-current`, and any value other than false/"false" turns the pill on.
  const current = ariaCurrent ?? (active ? "page" : undefined);
  const [rootProps, childProps] = useBlock(
    navItem,
    {
      active: current !== undefined && current !== false && current !== "false",
      primary: color === "primary",
      dense,
      disabled,
    },
    { className, styles },
  );

  const Comp = asChild ? Slot : "a";
  // A disabled item keeps the link role (an `<a>` with no `href` has none) but has no address, no tab stop
  // and no click; the block's disabled variant lets no pointer reach it. A router link given through `asChild`
  // keeps its own `href` and runs its own `onClick` before a slot's, so the click is cancelled in the capture
  // phase (default prevented, propagation stopped), and neither the child's handler nor an ancestor's runs.
  const disabledProps = disabled
    ? {
        href: undefined,
        role: "link",
        tabIndex: -1,
        onClickCapture: cancel,
        onAuxClickCapture: cancel,
      }
    : { onClick };

  return (
    <Comp {...rest} {...disabledProps} aria-current={current} {...rootProps}>
      {asChild ? (
        children
      ) : (
        <>
          {icon ? <span {...childProps("icon")}>{icon}</span> : null}
          {children}
        </>
      )}
    </Comp>
  );
};
