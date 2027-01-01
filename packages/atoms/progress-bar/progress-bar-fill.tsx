import "./progress-bar-fill.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { progressBarFill } from "./progress-bar-fill.block.web";

export interface ProgressBarFillProps {
  /** How much of the track is filled, from 0 to 100 */
  percent: number;
  /** An override block made with `defineBlock`, typed to this component's variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof progressBarFill>;
}

/** The filled part of a `ProgressBar`'s track. */
export const ProgressBarFill = ({ percent, styles }: ProgressBarFillProps) => {
  const [rootProps] = useBlock(
    progressBarFill,
    {},
    { styles, vars: { width: `${percent}%` } },
  );

  return <div {...rootProps} />;
};
