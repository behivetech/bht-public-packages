import { FlameIcon } from "./flame.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const FlameIconSizes = () => (
  <>
    <FlameIcon size="sm" />
    <FlameIcon />
    <FlameIcon size="lg" />
    <FlameIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedFlameIcon = () => <FlameIcon titleAccess="Flame" />;
