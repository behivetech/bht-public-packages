import {
  BREAKPOINTS_REM,
  holdsText,
  REM_DP,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { sidebarLayout } from "./sidebar-layout.block.native";

export interface SidebarLayoutProps extends Omit<
  ViewProps,
  "style" | "children"
> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof sidebarLayout>;
  /** Sidebar region content: drawn first, in a column 13.75rem (220 dp) wide, the web's default sidebar width; on a phone, a full-width row under the topbar and above the content */
  sidebar: ReactNode;
  /** Topbar region content, drawn above the content in the main column; on a phone, the top row of the layout, above the sidebar */
  topbar: ReactNode;
  /**
   * Main content region, which scrolls. Text you pass straight in (a string or a number, alone or in a list or a
   * fragment) is drawn in a `Text` with the content area's color and the body type; a `Text` of your own cannot
   * inherit them, because React Native has no inheritance
   */
  children?: ReactNode;
}

/**
 * The React Native renderer of SidebarLayout: a row of the sidebar and a main column that holds the topbar over
 * a scrolling content area, in the same block as the web's grid. The `--sidebar-layout-*` custom properties
 * (the sidebar width, topbar height and content color, padding and maximum width) have no native counterpart:
 * the sidebar column keeps the web's default width, the topbar is as tall as the element you pass, and the
 * content takes the rest; restyle through `styles`.
 *
 * On a phone (a window narrower than `sm`, 640 dp) the topbar is the top row, with the sidebar under it, full
 * width, and the content below, as on the web. It takes the height of its content there and the content area the rest, so keep
 * a phone's sidebar short, or limit the `side` child's height through `styles` and scroll the sidebar inside it.
 * Crossing that width (turning a phone from portrait to landscape, for example) mounts the topbar, sidebar and
 * content again in other parent views, so state kept inside them (an uncontrolled input's text, a scroll position)
 * starts over: keep it above the layout, or use controlled inputs.
 *
 * Safe area: the layout fills the screen, so the sidebar and topbar start under the status bar. Pass the insets
 * of your safe-area library as padding in `style`; the package depends on none.
 */
export const SidebarLayout = ({
  sidebar,
  topbar,
  children,
  style,
  styles,
  ...rest
}: SidebarLayoutProps) => {
  const [rootProps, childProps] = useBlock(
    sidebarLayout,
    {},
    { style, styles },
  );
  // text given straight to a slot is drawn in a themed Text: a string outside one would throw
  const asText = (node: ReactNode) =>
    holdsText(node) ? <Text {...childProps("slotText")}>{node}</Text> : node;
  // the block's `maxSm` holds while the window is narrower than sm; the phone's order differs from the wide one's
  // (topbar, sidebar, content), which a style cannot change, so the renderer picks the tree
  const { width } = useWindowDimensions();
  const isPhone = width < (BREAKPOINTS_REM.sm as number) * REM_DP;

  if (isPhone) {
    return (
      <View {...rest} {...rootProps}>
        {asText(topbar)}
        <View {...childProps("side")}>{asText(sidebar)}</View>
        <ScrollView role="main" {...childProps("content")}>
          <View {...childProps("inner")}>{asText(children)}</View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View {...rest} {...rootProps}>
      <View {...childProps("side")}>{asText(sidebar)}</View>
      <View {...childProps("main")}>
        {asText(topbar)}
        <ScrollView role="main" {...childProps("content")}>
          <View {...childProps("inner")}>{asText(children)}</View>
        </ScrollView>
      </View>
    </View>
  );
};
