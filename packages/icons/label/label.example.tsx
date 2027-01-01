import { LabelIcon } from "./label.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const LabelIconSizes = () => (
  <>
    <LabelIcon size="sm" />
    <LabelIcon />
    <LabelIcon size="lg" />
    <LabelIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedLabelIcon = () => <LabelIcon titleAccess="Label" />;
