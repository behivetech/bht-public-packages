import { useMemo, type HTMLAttributes } from "react";

import { GalleryActiveLightbox } from "./gallery-active-lightbox.js";
import { defaultRenderImage } from "./gallery-default-image.js";
import { GalleryGrid } from "./gallery-grid.js";
import { DEFAULT_LABELS } from "./gallery-labels.js";
import {
  type GalleryColumns,
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
} from "./gallery-types.js";
import { DEFAULT_COLUMNS, resolveColumns } from "./masonry.js";
import { useLightbox } from "./use-lightbox.js";
import "./gallery.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { gallery } from "./gallery.block.web";

export interface GalleryProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** The images, in the order the grid, Tab and the lightbox follow. An empty array renders nothing */
  images: GalleryImage[];
  /**
   * Columns: a number for every width, or `{ xs, md, lg }` for below 48rem, from
   * 48rem and from 64rem (any you omit keep the default). Up to 8. Defaults to
   * `{ xs: 2, md: 3, lg: 4 }`.
   */
  columns?: GalleryColumns;
  /**
   * Draws each image, so an app can pass `next/image`. Receives the image and
   * `{ context: "thumbnail" | "lightbox", sizes }`. Defaults to a lazy `<img>`.
   * Render a plain `<img>` (or a component that renders one): the grid fills
   * the tile with it.
   */
  renderImage?: GalleryRenderImage;
  /** Called with `true` and the opened index when the lightbox opens, and with `false` and the index showing when it closes */
  onOpenChange?: (open: boolean, index: number) => void;
  /** Replaces any of the built-in English texts, for translation */
  labels?: Partial<GalleryLabels>;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof gallery>;
}

/**
 * A responsive masonry image grid that opens a swipeable, keyboard-navigable
 * lightbox. It is one list in `images[]` order, so Tab, reading and lightbox
 * order agree; tiles keep each image's ratio and captions show in the lightbox
 * only. Built on `Modal`.
 */
export const Gallery = ({
  className,
  images,
  columns = DEFAULT_COLUMNS,
  renderImage = defaultRenderImage,
  onOpenChange,
  labels,
  styles,
  ...rest
}: GalleryProps) => {
  const counts = resolveColumns(columns);
  const [rootProps] = useBlock(gallery, {}, { className, styles });
  const lightbox = useLightbox({ onOpenChange });
  const mergedLabels = useMemo(
    () => ({ ...DEFAULT_LABELS, ...labels }),
    [labels],
  );
  const parts = { images, labels: mergedLabels, renderImage, lightbox };

  return images.length > 0 ? (
    <div {...rest} {...rootProps}>
      <GalleryGrid {...parts} columns={counts} styles={styles} />
      <GalleryActiveLightbox {...parts} />
    </div>
  ) : null;
};
