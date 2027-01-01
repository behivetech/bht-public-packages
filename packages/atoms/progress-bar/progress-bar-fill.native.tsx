import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { View } from "react-native";
import { progressBarFill } from "./progress-bar-fill.block.native";

export interface ProgressBarFillProps {
  /** How much of the track is filled, from 0 to 100 */
  percent: number;
  /** An override block made with `defineBlock`, typed to this component's variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof progressBarFill>;
}

/** The React Native renderer of the filled part of a `ProgressBar`'s track: its width is a share of the track. */
export const ProgressBarFill = ({ percent, styles }: ProgressBarFillProps) => {
  const [rootProps] = useBlock(
    progressBarFill,
    {},
    { styles, style: { width: `${percent}%` } },
  );

  return <View {...rootProps} />;
};
