import { InfoIcon } from "./info.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const InfoIconSizes = () => (
  <>
    <InfoIcon size="sm" />
    <InfoIcon />
    <InfoIcon size="lg" />
    <InfoIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedInfoIcon = () => <InfoIcon titleAccess="Info" />;
