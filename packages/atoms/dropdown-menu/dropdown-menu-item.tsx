import { type ReactNode, useState } from "react";
import * as RadixDropdownMenu from "@radix-ui/react-dropdown-menu";
import { CheckIcon } from "@behivetech/icons.check";
import "./dropdown-menu-item.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { dropdownMenuItem } from "./dropdown-menu-item.block.web";

export interface DropdownMenuItemProps {
  /** Identifies a radio item inside Radix's radio group; the item's `id` */
  value: string;
  /** Text shown for this item */
  label: string;
  /** Prevents this item from being selected; adds the `--disabled` modifier */
  disabled?: boolean;
  /** A small graphic shown before the label, for example an avatar. Decorative: hidden from assistive technology, so the label must say everything */
  icon?: ReactNode;
  /** Makes this a radio item (`menuitemradio`) that is checked or not; shows a check after the label and adds the `--checked` modifier. Leave undefined for a plain item */
  checked?: boolean;
  /** Called when the item is chosen */
  onSelect: () => void;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof dropdownMenuItem>;
}

/**
 * One item in DropdownMenu's popup. A block of its own (`BHT__DropdownMenuItem`)
 * so `disabled` and `highlighted` are styled through modifiers instead of
 * Radix's `data-disabled` and `data-highlighted`.
 */
export const DropdownMenuItem = ({
  value,
  label,
  disabled = false,
  icon,
  checked,
  onSelect,
  styles,
}: DropdownMenuItemProps) => {
  // Radix highlights an item exactly while it has focus (pointer move and
  // arrow keys both focus it), so focus and blur are the React signal.
  const [highlighted, setHighlighted] = useState(false);
  const [rootProps, childProps] = useBlock(
    dropdownMenuItem,
    { checked: checked === true, disabled, highlighted },
    { styles },
  );

  const isChoice = checked !== undefined;
  // A plain item keeps its label as the item's own text; icon and check need
  // the label in an element of its own to sit beside it.
  const content =
    icon === undefined && !isChoice ? (
      label
    ) : (
      <>
        {icon !== undefined && (
          <span {...childProps("icon")} aria-hidden="true">
            {icon}
          </span>
        )}
        <span {...childProps("label")}>{label}</span>
        {checked === true && <CheckIcon size="sm" {...childProps("check")} />}
      </>
    );
  // Radix names the item itself (`menuitem`, or `menuitemradio` for a choice); the block's role is for native.
  const rootRest = { ...rootProps };

  delete rootRest.role;
  const handlers = {
    disabled,
    ...rootRest,
    onSelect,
    onFocus: () => setHighlighted(true),
    onBlur: () => setHighlighted(false),
  };

  // Radix reads a radio item's checked state from its group's value.
  return isChoice ? (
    <RadixDropdownMenu.RadioItem {...handlers} value={value}>
      {content}
    </RadixDropdownMenu.RadioItem>
  ) : (
    <RadixDropdownMenu.Item {...handlers}>{content}</RadixDropdownMenu.Item>
  );
};
