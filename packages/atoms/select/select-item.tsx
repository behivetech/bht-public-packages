import { type ReactNode, useState } from "react";
import * as RadixSelect from "@radix-ui/react-select";
import "./select-item.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { selectItem } from "./select-item.block.web";

export interface SelectItemProps {
  /** Text shown for this option */
  label: string;
  /** Value submitted/reported when this option is chosen */
  value: string;
  /** Prevents this option from being selected; adds the `--disabled` modifier */
  disabled?: boolean;
  /** Marks this option as the current selection; adds the `--selected` modifier */
  selected?: boolean;
  /** A small graphic shown before the label, for example the colors of a theme. Decorative: hidden from assistive technology, so the label must say everything */
  swatch?: ReactNode;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof selectItem>;
}

/**
 * One option in Select's popup. A block of its own so `disabled`, `highlighted`
 * and `selected` are styled through modifiers instead of Radix's `data-*` attributes.
 * An optional `swatch` shows before the label, in the popup and, for the chosen
 * option, in the trigger.
 */
export const SelectItem = ({
  label,
  value,
  disabled = false,
  selected = false,
  swatch,
  styles,
}: SelectItemProps) => {
  // Radix highlights an option exactly while it has focus (pointer move and
  // arrow keys both focus it), so focus and blur are the React signal.
  const [highlighted, setHighlighted] = useState(false);
  const [rootProps, childProps] = useBlock(
    selectItem,
    { disabled, highlighted, selected },
    { styles },
  );

  // Radix sets `aria-selected` itself (true only while the option has focus, as its listbox does), and its
  // item props are spread after its own, so the block's `aria-selected` would win and change the markup:
  // the block declares the state (the builder requires it for a variant named `selected`), and the web
  // leaves the attribute to Radix.
  const radixOwned = Object.fromEntries(
    Object.entries(rootProps).filter(([name]) => name !== "aria-selected"),
  );

  return (
    <RadixSelect.Item
      value={value}
      disabled={disabled}
      textValue={label}
      {...radixOwned}
      onFocus={() => setHighlighted(true)}
      onBlur={() => setHighlighted(false)}
    >
      <RadixSelect.ItemText>
        {swatch !== undefined && (
          <span {...childProps("swatch")} aria-hidden="true">
            {swatch}
          </span>
        )}
        {label}
      </RadixSelect.ItemText>
      <RadixSelect.ItemIndicator {...childProps("indicator")}>
        <svg
          {...childProps("icon")}
          viewBox="0 0 12 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M1 5L4.5 8.5L11 1" />
        </svg>
      </RadixSelect.ItemIndicator>
    </RadixSelect.Item>
  );
};
