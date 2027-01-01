import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { Children, useState } from "react";
import {
  ScrollView,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { tabList } from "./tab-list.block.native";
import { TabListContext } from "./tabs-context.native";

export interface TabListProps extends Omit<ViewProps, "style"> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tabList>;
}

/**
 * The React Native renderer of TabList: a `tablist`. Give it an `accessibilityLabel` that names what the tabs
 * switch. Tabs that fit share the row in equal widths, as on the web: each is at least the list's width divided
 * by the number of tabs. A label too long for that share keeps its whole text on one line, its tab is wider, and
 * the list scrolls sideways.
 */
export const TabList = ({
  style,
  styles,
  children,
  onLayout,
  ...rest
}: TabListProps) => {
  const [rootProps, childProps] = useBlock(tabList, {}, { style, styles });
  const [width, setWidth] = useState<number>();
  const count = Children.toArray(children).length;
  // rounded down, so the shares never add up to more than the list and scroll it by a fraction of a point
  const share =
    width !== undefined && count > 0 ? Math.floor(width / count) : undefined;
  const measure = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
    onLayout?.(event);
  };

  return (
    <TabListContext.Provider value={share}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        {...rest}
        {...rootProps}
        contentContainerStyle={childProps("row").style}
        onLayout={measure}
        role="tablist"
      >
        {children}
      </ScrollView>
    </TabListContext.Provider>
  );
};
