import { type Ref } from "react";

import { ImageIcon } from "@behivetech/icons.image";
import {
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
} from "./gallery-types.js";
import { fitImage } from "./gallery-fit-image.js";
import { rowSpan } from "./masonry.js";
import { useImageStatus } from "@behivetech/hooks.use-image-status";
import "./gallery-thumbnail.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { galleryThumbnail } from "./gallery-thumbnail.block.web";

export interface GalleryThumbnailProps {
  image: GalleryImage;
  /** Position in `images[]`, passed back to `onOpen` */
  index: number;
  labels: GalleryLabels;
  renderImage: GalleryRenderImage;
  /** The `sizes` string handed to `renderImage` */
  sizes: string;
  onOpen: (index: number) => void;
  /** Lets Gallery return focus here when the lightbox closes */
  buttonRef: Ref<HTMLButtonElement>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof galleryThumbnail>;
}

/**
 * One grid tile: a button named by the image alt that opens the lightbox. Its
 * row span comes from the image's ratio, so it is the right height before the
 * image loads.
 */
export const GalleryThumbnail = ({
  image,
  index,
  labels,
  renderImage,
  sizes,
  onOpen,
  buttonRef,
  styles,
}: GalleryThumbnailProps) => {
  const { ref, status, handlers } = useImageStatus(image.src);
  const isError = status === "error";
  const [rootProps, childProps] = useBlock(
    galleryThumbnail,
    {},
    { styles, vars: { span: String(rowSpan(image)) } },
  );

  return (
    <li {...rootProps}>
      <button
        ref={buttonRef}
        type="button"
        {...childProps("button")}
        aria-haspopup="dialog"
        // A failed tile shows its own text; the name carries it (WCAG 2.5.3).
        aria-label={isError ? `${image.alt}, ${labels.unavailable}` : image.alt}
        onClick={() => onOpen(index)}
      >
        <span ref={ref} {...childProps("media")} {...handlers}>
          {isError ? (
            <span {...childProps("unavailable")}>
              <ImageIcon size="lg" />
              {labels.unavailable}
            </span>
          ) : (
            fitImage(
              renderImage(image, { context: "thumbnail", sizes }),
              (className) => childProps("image", { className }).className,
            )
          )}
        </span>
      </button>
    </li>
  );
};
