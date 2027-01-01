import { type HTMLAttributes } from "react";

import "./progress-bar.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { progressBar } from "./progress-bar.block.web";
import { ProgressBarFill } from "./progress-bar-fill";
import { toPercent } from "./to-percent";

export interface ProgressBarProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "role"
> {
  /** How much is done, from 0 to 100; a value outside that is held to it, and a fraction is rounded down, so 100% shows only at 100. A value above 0 always shows a visible sliver */
  value: number;
  /** The accessible name of the bar, for example "Stories done"; a screen reader says it before the value */
  label: string;
  /** What a screen reader says for the value, for example "7 of 12 Stories done"; defaults to the percentage */
  valueText?: string;
  /** Shows the whole-number percentage in bold beside the track; defaults to true */
  showValue?: boolean;
  /** A short visible text after the track and the percentage, for example "7 of 12" or "No Stories" */
  caption?: string;
  /** Additional class names to merge with the component root element */
  className?: string;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof progressBar>;
}

/**
 * A horizontal progress bar: a track, a fill, the percentage in bold and a short caption. It is a `progressbar`
 * with an accessible `label` and `valueText`, and the percentage and caption are text, so the state never rests on
 * the fill's color alone. A bar with nothing done shows an empty track; give it `showValue={false}` and a caption
 * such as "No Stories" when there is nothing to measure.
 */
export const ProgressBar = ({
  value,
  label,
  valueText,
  showValue = true,
  caption,
  className,
  styles,
  ...rest
}: ProgressBarProps) => {
  const percent = toPercent(value);
  const [rootProps, childProps] = useBlock(
    progressBar,
    {},
    {
      className,
      styles,
      a11y: {
        label,
        valueNow: percent,
        valueText: valueText ?? `${percent}%`,
      },
    },
  );

  // The builder treats `progressbar` as the role a `progress` element implies, so it writes none; the root is a
  // `div`, so the role is written here.
  return (
    <div {...rest} {...rootProps} role="progressbar">
      <div {...childProps("track")}>
        {percent > 0 && <ProgressBarFill percent={percent} />}
      </div>
      {showValue && <span {...childProps("value")}>{`${percent}%`}</span>}
      {caption && <span {...childProps("caption")}>{caption}</span>}
    </div>
  );
};
