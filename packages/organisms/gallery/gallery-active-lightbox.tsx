import { GalleryLightbox } from "./gallery-lightbox.js";
import {
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
} from "./gallery-types.js";
import { type LightboxState } from "./use-lightbox.js";

export interface GalleryActiveLightboxProps {
  /** All the images; the open one is shown */
  images: GalleryImage[];
  /** Every text, already merged with the defaults */
  labels: GalleryLabels;
  /** Draws the image in the lightbox */
  renderImage: GalleryRenderImage;
  /** Says which image is open and handles navigation, close and focus return */
  lightbox: LightboxState;
}

/** The lightbox for the image that is open, and nothing while none is. */
export const GalleryActiveLightbox = ({
  images,
  labels,
  renderImage,
  lightbox,
}: GalleryActiveLightboxProps) => {
  const { openIndex } = lightbox;
  const image = openIndex === null ? undefined : images[openIndex];

  return image && openIndex !== null ? (
    <GalleryLightbox
      image={image}
      total={images.length}
      index={openIndex}
      labels={labels}
      renderImage={renderImage}
      onIndexChange={lightbox.changeIndex}
      onClose={lightbox.close}
      onCloseAutoFocus={lightbox.restoreFocus}
    />
  ) : null;
};
