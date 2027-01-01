import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { useId, useState } from "react";
import {
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { TabsContext } from "./tabs-context.native";
import { tabs } from "./tabs.block.native";

export interface TabsProps extends Omit<ViewProps, "style"> {
  /** The selected tab's value when controlled */
  value?: string;
  /** The tab selected first when uncontrolled */
  defaultValue?: string;
  /** Called with the value of the tab the user selected */
  onValueChange?: (value: string) => void;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tabs>;
}

/**
 * The React Native renderer of Tabs: the same block as the web one, with the same `value`, `defaultValue` and
 * `onValueChange` props. Compose it with `TabList`, `Tab` and `TabPanel`. There are no arrow keys on native: a
 * screen reader moves between the tabs, which announce themselves as `tab`s of a `tablist` with their selected state.
 */
export const Tabs = ({
  value,
  defaultValue = "",
  onValueChange,
  style,
  styles,
  children,
  ...rest
}: TabsProps) => {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const selected = value ?? internalValue;
  const [rootProps] = useBlock(tabs, {}, { style, styles });
  const baseId = useId();
  const select = (next: string) => {
    // a controlled Tabs shows the `value` it is given: only the owner of the value changes it
    if (value === undefined) {
      setInternalValue(next);
    }
    onValueChange?.(next);
  };
  const tabId = (tab: string) => `${baseId}-tab-${tab}`;

  return (
    <View {...rest} {...rootProps}>
      <TabsContext.Provider value={{ selected, select, tabId }}>
        {children}
      </TabsContext.Provider>
    </View>
  );
};
