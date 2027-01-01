import { GalleryThumbnail } from "./gallery-thumbnail.js";
import {
  type GalleryBreakpoint,
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
} from "./gallery-types.js";
import { thumbnailSizes } from "./masonry.js";
import { type LightboxState } from "./use-lightbox.js";
import "./gallery.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { gallery } from "./gallery.block.web";

export interface GalleryGridProps {
  /** The images, in the order the list renders them */
  images: GalleryImage[];
  /** The resolved column count per breakpoint */
  columns: Record<GalleryBreakpoint, number>;
  /** Every text, already merged with the defaults */
  labels: GalleryLabels;
  /** Draws each thumbnail */
  renderImage: GalleryRenderImage;
  /** Opens the lightbox and registers each thumbnail for focus return */
  lightbox: LightboxState;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof gallery>;
}

/** The list of thumbnails, in `images[]` order. */
export const GalleryGrid = ({
  images,
  columns,
  labels,
  renderImage,
  lightbox,
  styles,
}: GalleryGridProps) => {
  const [, childProps] = useBlock(gallery, {}, { styles });
  const sizes = thumbnailSizes(columns);
  // The block turns each count into the grid template of its breakpoint: no class per count.
  const list = childProps("list", {
    vars: {
      xs: String(columns.xs),
      md: String(columns.md),
      lg: String(columns.lg),
    },
  });

  return (
    <ul role="list" {...list}>
      {images.map((image, index) => (
        <GalleryThumbnail
          key={`${image.src}:${index}`}
          image={image}
          index={index}
          labels={labels}
          renderImage={renderImage}
          sizes={sizes}
          onOpen={lightbox.open}
          buttonRef={lightbox.registerThumbnail(index)}
        />
      ))}
    </ul>
  );
};
