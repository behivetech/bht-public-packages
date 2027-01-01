import { ImageIcon } from "./image.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ImageIconSizes = () => (
  <>
    <ImageIcon size="sm" />
    <ImageIcon />
    <ImageIcon size="lg" />
    <ImageIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedImageIcon = () => <ImageIcon titleAccess="Image" />;
