import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import {
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { useTabs } from "./tabs-context.native";
import { tabPanel } from "./tab-panel.block.native";

export interface TabPanelProps extends Omit<ViewProps, "style"> {
  /** The `value` of the `Tab` that shows this panel */
  value: string;
  /** Keeps the panel mounted while it is not selected (hidden, and out of the screen reader's reach), so its state survives a tab switch */
  forceMount?: boolean;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tabPanel>;
}

/**
 * The React Native renderer of TabPanel: a `tabpanel` named by its `Tab` (`accessibilityLabelledBy`, which Android
 * reads; pass an `accessibilityLabel` for iOS). Only the selected panel is mounted, unless `forceMount` keeps every
 * panel mounted. Text given straight to the panel (a string or a number, alone or in a list or a
 * fragment) is drawn in a `Text` with the on-surface color and the body type; a `Text` of your own cannot
 * inherit them, because React Native has no inheritance.
 */
export const TabPanel = ({
  value,
  forceMount = false,
  style,
  styles,
  children,
  ...rest
}: TabPanelProps) => {
  const { selected, tabId } = useTabs();
  const isSelected = selected === value;
  // the panel is named by its tab, as on the web: by reference, which Android reads (iOS takes an `accessibilityLabel`)
  const [rootProps, childProps] = useBlock(
    tabPanel,
    { unselected: !isSelected },
    { style, styles, a11y: { labelledBy: tabId(value) } },
  );

  return isSelected || forceMount ? (
    <View
      {...rest}
      {...rootProps}
      accessibilityElementsHidden={!isSelected}
      importantForAccessibility={isSelected ? "auto" : "no-hide-descendants"}
    >
      {holdsText(children) ? (
        <Text {...childProps("panelText")}>{children}</Text>
      ) : (
        children
      )}
    </View>
  ) : null;
};
