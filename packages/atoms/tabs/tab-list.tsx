import * as RadixTabs from "@radix-ui/react-tabs";

import "./tab-list.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { tabList } from "./tab-list.block.web";

export interface TabListProps extends Omit<
  RadixTabs.TabsListProps,
  "className"
> {
  /** Additional class names to merge with the component root element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tabList>;
}

/** The row of `Tab` buttons. Give it an `aria-label` that names what the tabs switch. */
export const TabList = ({ className, styles, ...rest }: TabListProps) => {
  const [rootProps] = useBlock(tabList, {}, { className, styles });

  return <RadixTabs.List {...rest} {...rootProps} />;
};
