import { ProgressBar } from "./progress-bar.js";

/** A bar with the percentage and a caption: 7 of 12 done. */
export const BasicProgressBar = () => (
  <ProgressBar
    label="Stories done"
    value={58}
    valueText="7 of 12 Stories done"
    caption="7 of 12"
  />
);

/** Nothing to measure: an empty track and a caption in place of the percentage. */
export const ProgressBarWithNothingToMeasure = () => (
  <ProgressBar
    label="Stories done"
    value={0}
    valueText="No Stories"
    showValue={false}
    caption="No Stories"
  />
);

/** A very small value still shows a sliver of fill. */
export const ProgressBarSmallValue = () => (
  <ProgressBar label="Stories done" value={1} caption="1 of 100" />
);
