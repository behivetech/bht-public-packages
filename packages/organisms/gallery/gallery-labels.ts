import { type GalleryLabels } from "./gallery-types.js";

/** English defaults; pass `labels` to Gallery to translate any of them. */
export const DEFAULT_LABELS: GalleryLabels = {
  close: "Close",
  previous: "Previous image",
  next: "Next image",
  image: "Image",
  counter: "{current} of {total}",
  loading: "Loading image",
  unavailable: "Image unavailable",
  failed: "This image could not be loaded.",
};
