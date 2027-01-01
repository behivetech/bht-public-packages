import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { sidebar } from "./sidebar.block.native";

export interface SidebarProps extends Omit<ViewProps, "style" | "children"> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof sidebar>;
  /**
   * Content to render inside the sidebar. Text you pass straight in (a string or a number, alone or in a list or
   * a fragment) is drawn in a `Text` with the sidebar's color and the body type; a `Text` of your own cannot
   * inherit them, because React Native has no inheritance
   */
  children?: ReactNode;
}

/**
 * The React Native renderer of Sidebar: a column container with the same surface. The web's sticky, scrolling,
 * full-height behavior has no native counterpart: give it a height (or `flex: 1`) through `style` and put a
 * `ScrollView` inside when the content can overflow.
 */
export const Sidebar = ({ style, styles, children, ...rest }: SidebarProps) => {
  const [rootProps, childProps] = useBlock(sidebar, {}, { style, styles });

  return (
    <View {...rest} {...rootProps}>
      {holdsText(children) ? (
        <Text {...childProps("text")}>{children}</Text>
      ) : (
        children
      )}
    </View>
  );
};
