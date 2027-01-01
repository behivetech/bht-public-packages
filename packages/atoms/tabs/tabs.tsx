import * as RadixTabs from "@radix-ui/react-tabs";
import { useState } from "react";

import { TabsContext } from "./tabs-context.js";
import "./tabs.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { tabs } from "./tabs.block.web";

export interface TabsProps extends Omit<
  RadixTabs.TabsProps,
  "className" | "value" | "defaultValue" | "onValueChange"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** The selected tab's value when controlled */
  value?: string;
  /** The tab selected first when uncontrolled */
  defaultValue?: string;
  /** Called with the value of the tab the user selected */
  onValueChange?: (value: string) => void;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tabs>;
}

/**
 * A set of panels where one shows at a time, chosen from a row of tabs. Compose
 * it with `TabList`, `Tab` and `TabPanel`. The arrow keys move between tabs,
 * Home and End jump to the first and last, and the selected tab is the one tab
 * stop of the row.
 */
export const Tabs = ({
  className,
  children,
  value,
  defaultValue = "",
  onValueChange,
  styles,
  ...rest
}: TabsProps) => {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const selected = value ?? internalValue;
  const [rootProps] = useBlock(tabs, {}, { className, styles });
  const handleValueChange = (next: string) => {
    setInternalValue(next);
    onValueChange?.(next);
  };

  return (
    <RadixTabs.Root
      {...rest}
      {...rootProps}
      value={selected}
      onValueChange={handleValueChange}
    >
      <TabsContext.Provider value={selected}>{children}</TabsContext.Provider>
    </RadixTabs.Root>
  );
};
