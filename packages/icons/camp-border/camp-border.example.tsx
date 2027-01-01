import { CampBorderIcon } from "./camp-border.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CampBorderIconSizes = () => (
  <>
    <CampBorderIcon size="sm" />
    <CampBorderIcon />
    <CampBorderIcon size="lg" />
    <CampBorderIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCampBorderIcon = () => (
  <CampBorderIcon titleAccess="Camp Border" />
);
