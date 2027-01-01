import { Spinner } from "./spinner.js";

export const SmallSpinner = () => {
  return <Spinner size="sm" />;
};

export const MediumSpinner = () => {
  return <Spinner size="md" />;
};

export const LargeSpinner = () => {
  return <Spinner size="lg" />;
};

export const SpinnerWithCustomLabel = () => {
  return <Spinner size="md" label="Saving changes" />;
};
