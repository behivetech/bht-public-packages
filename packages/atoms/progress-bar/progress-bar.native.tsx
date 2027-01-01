import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import {
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { progressBar } from "./progress-bar.block.native";
import { ProgressBarFill } from "./progress-bar-fill.native";
import { toPercent } from "./to-percent";

export interface ProgressBarProps extends Omit<
  ViewProps,
  "children" | "style"
> {
  /** How much is done, from 0 to 100; a value outside that is held to it. A value above 0 always shows a visible sliver */
  value: number;
  /** The accessible name of the bar, for example "Stories done"; a screen reader says it before the value */
  label: string;
  /** What a screen reader says for the value, for example "7 of 12 Stories done"; defaults to the percentage */
  valueText?: string;
  /** Shows the whole-number percentage in bold beside the track; defaults to true */
  showValue?: boolean;
  /** A short visible text after the track and the percentage, for example "7 of 12" or "No Stories" */
  caption?: string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof progressBar>;
}

/**
 * The React Native renderer of ProgressBar: the same block and the same props as the web one. The fill's width
 * is a percentage of the track, a `progressbar` role with the label, the value and its text on the root.
 */
export const ProgressBar = ({
  value,
  label,
  valueText,
  showValue = true,
  caption,
  style,
  styles,
  ...rest
}: ProgressBarProps) => {
  const percent = toPercent(value);
  const [rootProps, childProps] = useBlock(
    progressBar,
    {},
    {
      style,
      styles,
      a11y: {
        label,
        valueNow: percent,
        valueText: valueText ?? `${percent}%`,
      },
    },
  );

  return (
    <View {...rest} {...rootProps} accessible>
      <View {...childProps("track")}>
        {percent > 0 && <ProgressBarFill percent={percent} />}
      </View>
      {showValue && <Text {...childProps("value")}>{`${percent}%`}</Text>}
      {caption ? <Text {...childProps("caption")}>{caption}</Text> : null}
    </View>
  );
};
