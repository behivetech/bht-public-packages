import { type ReactNode, useId, useState } from "react";
import * as RadixDropdownMenu from "@radix-ui/react-dropdown-menu";
import { DropdownMenuContent } from "./dropdown-menu-content.js";
import { DropdownMenuItem as DropdownMenuItemRow } from "./dropdown-menu-item.js";

export interface DropdownMenuItem {
  /** Unique identifier for this item, passed to onSelect */
  id: string;
  /** Text shown for this item */
  label: string;
  /** Prevents this item from being selected */
  disabled?: boolean;
  /** A small graphic shown before the label, for example an avatar. Decorative: hidden from assistive technology */
  icon?: ReactNode;
  /** Makes the item a `menuitemradio` that is checked or not, with a check after the label. Give it to every item that is a choice, true for the current one; leave it out for plain actions */
  checked?: boolean;
}

export interface DropdownMenuProps {
  /** Element that opens the menu when activated — receives the trigger's props via Radix's `asChild` */
  trigger: ReactNode;
  /** Items rendered in the menu */
  items: DropdownMenuItem[];
  /** Called with the selected item's id when an item is chosen */
  onSelect: (id: string) => void;
  /** Controlled open state */
  open?: boolean;
  /** Called when the open state changes (trigger click, item select, outside click, Escape) */
  onOpenChange?: (open: boolean) => void;
  /** A heading above the items, for example "Switch organization"; omit for none */
  heading?: string;
  /** Alignment of the menu relative to the trigger; defaults to "start" */
  align?: "start" | "center" | "end";
  /** Additional class names to merge with the menu content element */
  className?: string;
}

/**
 * A trigger element that opens a list of selectable items, built on Radix's
 * `DropdownMenu` for focus management, keyboard navigation, and outside-click/
 * Escape-to-close.
 */
export const DropdownMenu = ({
  trigger,
  items,
  onSelect,
  open,
  onOpenChange,
  heading,
  align = "start",
  className,
}: DropdownMenuProps) => {
  // Tracks the open state so the content can carry `--open` / `--closed`;
  // a controlled `open` wins.
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open ?? internalOpen;
  const headingId = useId();

  const checkedItem = items.find((item) => item.checked === true);
  const hasChoices = items.some((item) => item.checked !== undefined);

  // Once any item is a choice, items that are not choices are actions: they
  // follow the choices after a separator, outside the radio group.
  const toRow = (item: DropdownMenuItem) => (
    <DropdownMenuItemRow
      key={item.id}
      value={item.id}
      label={item.label}
      disabled={item.disabled}
      icon={item.icon}
      checked={item.checked}
      onSelect={() => onSelect(item.id)}
    />
  );
  const choices = hasChoices
    ? items.filter((item) => item.checked !== undefined)
    : items;
  const actions = hasChoices
    ? items.filter((item) => item.checked === undefined)
    : [];
  const rows = choices.map(toRow);

  const handleOpenChange = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <RadixDropdownMenu.Root open={isOpen} onOpenChange={handleOpenChange}>
      <RadixDropdownMenu.Trigger asChild>{trigger}</RadixDropdownMenu.Trigger>
      <RadixDropdownMenu.Portal>
        <DropdownMenuContent
          open={isOpen}
          align={align}
          className={className}
          heading={heading}
          headingId={headingId}
          footer={actions.length > 0 ? actions.map(toRow) : undefined}
        >
          {hasChoices ? (
            <RadixDropdownMenu.RadioGroup
              value={checkedItem?.id ?? ""}
              aria-labelledby={heading === undefined ? undefined : headingId}
            >
              {rows}
            </RadixDropdownMenu.RadioGroup>
          ) : (
            rows
          )}
        </DropdownMenuContent>
      </RadixDropdownMenu.Portal>
    </RadixDropdownMenu.Root>
  );
};
