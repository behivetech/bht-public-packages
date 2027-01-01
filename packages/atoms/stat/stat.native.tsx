import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { stat } from "./stat.block.native";

export interface StatProps extends Omit<ViewProps, "style" | "children"> {
  /** Descriptive label shown above the value */
  label: string;
  /** The primary metric to display */
  value: string | number;
  /** Optional prefix rendered before the value (e.g. "$") */
  prefix?: ReactNode;
  /** Optional suffix rendered after the value (e.g. "%", "ms") */
  suffix?: ReactNode;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof stat>;
}

/** Whether an affix has anything to draw: a `0` counts, `null`, `undefined`, `false` and `true` do not. */
const hasContent = (node: ReactNode): boolean =>
  node !== null && node !== undefined && typeof node !== "boolean";

/**
 * The React Native renderer of Stat: the same block as the web one, with the same props. The label, the value,
 * the prefix and the suffix each sit in a `Text`, whatever node the prefix and suffix are.
 */
export const Stat = ({
  label,
  value,
  prefix,
  suffix,
  style,
  styles,
  ...rest
}: StatProps) => {
  const [rootProps, childProps] = useBlock(stat, {}, { style, styles });

  return (
    <View {...rest} {...rootProps}>
      <Text {...childProps("label")}>{label}</Text>
      <View {...childProps("valueRow")}>
        {hasContent(prefix) && <Text {...childProps("prefix")}>{prefix}</Text>}
        <Text {...childProps("value")}>{value}</Text>
        {hasContent(suffix) && <Text {...childProps("suffix")}>{suffix}</Text>}
      </View>
    </View>
  );
};
