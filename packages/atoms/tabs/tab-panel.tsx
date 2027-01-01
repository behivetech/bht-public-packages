import * as RadixTabs from "@radix-ui/react-tabs";
import { useSelectedTab } from "./tabs-context.js";

import "./tab-panel.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { tabPanel } from "./tab-panel.block.web";

export interface TabPanelProps extends Omit<
  RadixTabs.TabsContentProps,
  "className"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** The `value` of the `Tab` that shows this panel */
  value: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tabPanel>;
}

/** The content of one tab. Only the selected panel is mounted, unless `forceMount` keeps every panel mounted (the others are hidden) so their state survives a tab switch. */
export const TabPanel = ({
  className,
  value,
  styles,
  ...rest
}: TabPanelProps) => {
  const selected = useSelectedTab();
  // Radix names the panel by its tab (`aria-labelledby`), which is the name a `tabpanel` needs.
  const [rootProps] = useBlock(
    tabPanel,
    {},
    { className, styles, a11y: { named: true } },
  );

  return (
    <RadixTabs.Content
      {...rest}
      value={value}
      hidden={selected !== value}
      {...rootProps}
    />
  );
};
