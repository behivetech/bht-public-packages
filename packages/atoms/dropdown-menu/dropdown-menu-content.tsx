import { type ReactNode } from "react";
import * as RadixDropdownMenu from "@radix-ui/react-dropdown-menu";

import "./dropdown-menu-content.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { dropdownMenuContent } from "./dropdown-menu-content.block.web";

export interface DropdownMenuContentProps {
  /** Whether the menu is open; adds `--open`, or `--closed` while it animates out */
  open: boolean;
  /** Alignment of the menu relative to the trigger */
  align: "start" | "center" | "end";
  /** Additional class names to merge with the content element */
  className?: string;
  /** A heading above the items; it labels the menu for assistive technology */
  heading?: string;
  /** The `id` of the heading, so the choice group can name itself by it */
  headingId?: string;
  /** Items after a separator, for actions that are not part of the choices above */
  footer?: ReactNode;
  /** The menu items */
  children: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof dropdownMenuContent>;
}

/**
 * DropdownMenu's popup. A block of its own (`BHT__DropdownMenuContent`) so the
 * open and closed animations are styled through modifiers instead of Radix's
 * `data-state`.
 */
export const DropdownMenuContent = ({
  open,
  align,
  className,
  heading,
  headingId,
  footer,
  children,
  styles,
}: DropdownMenuContentProps) => {
  const [rootProps, childProps] = useBlock(
    dropdownMenuContent,
    { open, closed: !open },
    { className, styles },
  );

  return (
    <RadixDropdownMenu.Content {...rootProps} align={align} sideOffset={4}>
      {heading !== undefined && (
        <RadixDropdownMenu.Label id={headingId} {...childProps("heading")}>
          {heading}
        </RadixDropdownMenu.Label>
      )}
      {children}
      {footer !== undefined && (
        <>
          <RadixDropdownMenu.Separator {...childProps("separator")} />
          {footer}
        </>
      )}
    </RadixDropdownMenu.Content>
  );
};
