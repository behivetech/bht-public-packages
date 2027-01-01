import { WavesIcon } from "./waves.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const WavesIconSizes = () => (
  <>
    <WavesIcon size="sm" />
    <WavesIcon />
    <WavesIcon size="lg" />
    <WavesIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedWavesIcon = () => <WavesIcon titleAccess="Waves" />;
