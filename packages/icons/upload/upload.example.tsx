import { UploadIcon } from "./upload.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const UploadIconSizes = () => (
  <>
    <UploadIcon size="sm" />
    <UploadIcon />
    <UploadIcon size="lg" />
    <UploadIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedUploadIcon = () => <UploadIcon titleAccess="Upload" />;
