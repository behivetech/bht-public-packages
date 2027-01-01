import { type ReactNode } from "react";
import * as RadixSelect from "@radix-ui/react-select";

import "./select-content.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { selectContent } from "./select-content.block.web";

export interface SelectContentProps {
  /** Whether the popup is open; adds `--open`, or `--closed` while it animates out */
  open: boolean;
  /** The option items */
  children: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof selectContent>;
}

/**
 * Select's popup. A block of its own (`BHT__SelectContent`) so the open and
 * closed animations are styled through modifiers instead of Radix's
 * `data-state`.
 */
export const SelectContent = ({
  open,
  children,
  styles,
}: SelectContentProps) => {
  const [rootProps, childProps] = useBlock(
    selectContent,
    { open, closed: !open },
    { styles },
  );

  return (
    <RadixSelect.Content {...rootProps} position="popper" sideOffset={4}>
      <RadixSelect.Viewport {...childProps("viewport")}>
        {children}
      </RadixSelect.Viewport>
    </RadixSelect.Content>
  );
};
