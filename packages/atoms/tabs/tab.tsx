import * as RadixTabs from "@radix-ui/react-tabs";

import { useSelectedTab } from "./tabs-context.js";
import "./tab.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { tab } from "./tab.block.web";

export interface TabProps extends Omit<
  RadixTabs.TabsTriggerProps,
  "className"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Identifies the tab and the `TabPanel` it shows */
  value: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tab>;
}

/** One tab button. It shows its `TabPanel` of the same `value` when selected. */
export const Tab = ({ className, value, styles, ...rest }: TabProps) => {
  const selected = useSelectedTab();
  const [rootProps] = useBlock(
    tab,
    { selected: selected === value, disabled: Boolean(rest.disabled) },
    { className, styles },
  );

  return <RadixTabs.Trigger {...rest} value={value} {...rootProps} />;
};
