import {
  pressHandlers,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { useContext, type ReactNode } from "react";
import {
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { TabListContext, useTabs } from "./tabs-context.native";
import { tab } from "./tab.block.native";

export interface TabProps extends Omit<
  PressableProps,
  "style" | "children" | "onPress"
> {
  /** Identifies the tab and the `TabPanel` it shows */
  value: string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tab>;
  /** The tab's label */
  children?: ReactNode;
}

/**
 * The React Native renderer of Tab: a `tab` that shows its `TabPanel` of the same `value` when pressed, and
 * announces whether it is selected. Your press, hover and focus handlers are called after the block's own, and
 * a `hitSlop` you pass is the tab's.
 */
export const Tab = ({ value, style, styles, children, ...rest }: TabProps) => {
  const { selected, select, tabId } = useTabs();
  // the tab's share of its list: every tab is at least that wide, so tabs that fit are equal
  const share = useContext(TabListContext);
  const [rootProps, childProps] = useBlock(
    tab,
    { selected: selected === value, disabled: Boolean(rest.disabled) },
    {
      style: share === undefined ? style : [{ minWidth: share }, style],
      styles,
      // The block's own handlers track its states; the consumer's are called after them, not replaced by the spread.
      handlers: pressHandlers(rest),
      hitSlop: rest.hitSlop,
    },
  );

  return (
    <Pressable
      // the id its panel is named by; a `nativeID` of your own wins, and the panel then needs an `accessibilityLabel`
      nativeID={tabId(value)}
      {...rest}
      {...rootProps}
      accessibilityState={{
        ...rootProps.accessibilityState,
        selected: selected === value,
        disabled: Boolean(rest.disabled),
      }}
      onPress={() => select(value)}
    >
      <Text {...childProps("label")} numberOfLines={1}>
        {children}
      </Text>
    </Pressable>
  );
};
