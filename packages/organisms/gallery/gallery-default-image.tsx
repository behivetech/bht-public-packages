import { type GalleryRenderImage } from "./gallery-types.js";

/** The built-in image renderer: a lazy `<img>`. */
export const defaultRenderImage: GalleryRenderImage = (image, { context }) => (
  <img
    src={image.src}
    alt={image.alt}
    width={image.width}
    height={image.height}
    loading={context === "thumbnail" ? "lazy" : "eager"}
    decoding="async"
  />
);
