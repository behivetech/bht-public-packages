import { cloneElement, Fragment, isValidElement, type ReactNode } from "react";
import { ImageIcon } from "@behivetech/icons.image";
import { useImageStatus } from "@behivetech/hooks.use-image-status";
import "./image-card-media.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { imageCardMedia } from "./image-card-media.block.web";

/** The media box ratios the design allows, written as CSS ratios. */
export type ImageCardAspectRatio = "4/5" | "1/1" | "3/2";

export interface ImageCardMediaProps {
  /** The image, or any node that holds one; see `ImageCardProps.media` */
  media: ReactNode;
  /** Label for the failed-image fallback, read before the image's alt text */
  unavailableLabel: string;
  /** Aspect ratio of the box, held before the image loads */
  aspectRatio: ImageCardAspectRatio;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof imageCardMedia>;
}

/** Variant per ratio; a lookup, so a new ratio is one key here and one variant in the block. */
const ASPECT_VARIANTS = {
  "4/5": "aspect_4_5",
  "1/1": "aspect_1_1",
  "3/2": "aspect_3_2",
} as const;

/**
 * Names the image inside `media` so a changed image clears an earlier failure.
 * It reads `src` from the root element only, because the image is replaced by
 * the fallback once it fails and can no longer be read from the DOM.
 */
const getMediaKey = (media: ReactNode): string => {
  let key = "";
  if (isValidElement<{ src?: string | { src?: string } }>(media)) {
    const { src } = media.props;
    key = (typeof src === "string" ? src : src?.src) ?? "";
  }
  return key;
};

/**
 * The card's media box: holds its aspect ratio before the image paints and
 * swaps a failed image for an image icon at the same ratio.
 */
export const ImageCardMedia = ({
  media,
  unavailableLabel,
  aspectRatio,
  styles,
}: ImageCardMediaProps) => {
  const { ref, status, alt, handlers } = useImageStatus(getMediaKey(media));
  const [rootProps, childProps] = useBlock(
    imageCardMedia,
    { [ASPECT_VARIANTS[aspectRatio]]: true },
    { styles },
  );

  // The one element given is drawn to fill the box by its own class; anything else (text, a fragment) is left as it is.
  const element =
    isValidElement<{ className?: string }>(media) && media.type !== Fragment
      ? media
      : undefined;
  const content = element
    ? cloneElement(element, {
        className: childProps("image", { className: element.props.className })
          .className,
      })
    : media;

  return (
    <div ref={ref} {...rootProps} {...handlers}>
      {status === "error" ? (
        <span
          {...childProps("fallback")}
          role="img"
          aria-label={alt ? `${unavailableLabel}: ${alt}` : unavailableLabel}
        >
          <ImageIcon size="xl" aria-hidden="true" />
        </span>
      ) : (
        content
      )}
    </div>
  );
};
