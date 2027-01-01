import { ImageIcon } from "@behivetech/icons.image";
import { Spinner } from "@behivetech/atoms.spinner";
import {
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
} from "./gallery-types.js";
import { fitImage } from "./gallery-fit-image.js";
import { useImageStatus } from "@behivetech/hooks.use-image-status";
import { useSwipe } from "./use-swipe.js";
import "./gallery-lightbox-stage.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { galleryLightboxStage } from "./gallery-lightbox-stage.block.web";

/** The `sizes` string for the lightbox image: it fills the viewport */
export const LIGHTBOX_SIZES = "100vw";

export interface GalleryLightboxStageProps {
  image: GalleryImage;
  /** Position in `images[]`; a new index mounts a fresh image */
  index: number;
  labels: GalleryLabels;
  renderImage: GalleryRenderImage;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof galleryLightboxStage>;
}

/**
 * The lightbox's image area and swipe surface. While an image loads it shows a
 * placeholder of the image's own shape and a spinner; a failed image shows a
 * message. The image is keyed by `index`, so the previous bitmap is never left
 * on screen under the next image's counter.
 */
export const GalleryLightboxStage = ({
  image,
  index,
  labels,
  renderImage,
  canGoPrevious,
  canGoNext,
  onPrevious,
  onNext,
  styles,
}: GalleryLightboxStageProps) => {
  const [rootProps, childProps] = useBlock(
    galleryLightboxStage,
    {},
    { styles },
  );
  const { ref, status, handlers } = useImageStatus(`${index}:${image.src}`);
  const { trackRef, handlers: swipeHandlers } = useSwipe({
    canGoPrevious,
    canGoNext,
    onPrevious,
    onNext,
  });

  return (
    <div {...rootProps} aria-busy={status === "loading"} {...swipeHandlers}>
      <div ref={trackRef} {...childProps("track")}>
        <div key={index} ref={ref} {...childProps("image")} {...handlers}>
          {status === "loading" && (
            // Holds the image's shape (contain, like the image) until it loads.
            <svg
              {...childProps("placeholder")}
              viewBox={`0 0 ${image.width} ${image.height}`}
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
              focusable="false"
            >
              <rect
                {...childProps("placeholderFill")}
                width={image.width}
                height={image.height}
              />
            </svg>
          )}
          {status === "error" ? (
            <p {...childProps("failed")}>
              <ImageIcon size="lg" />
              {labels.failed}
            </p>
          ) : (
            fitImage(
              renderImage(image, {
                context: "lightbox",
                sizes: LIGHTBOX_SIZES,
              }),
              (className) => childProps("bitmap", { className }).className,
            )
          )}
        </div>
        {status === "loading" && (
          <Spinner
            {...childProps("spinner")}
            size="lg"
            label={labels.loading}
          />
        )}
      </div>
    </div>
  );
};
