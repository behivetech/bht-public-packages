import { type GalleryLabels } from "./gallery-types.js";
import "./gallery-lightbox.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { galleryLightbox } from "./gallery-lightbox.block.web";

export interface GalleryLightboxTitleProps {
  /** Its position in `images[]` */
  index: number;
  /** How many images there are */
  total: number;
  labels: GalleryLabels;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof galleryLightbox>;
}

/**
 * The dialog title: a polite live region reading "Image 4 of 12", so each
 * change is announced.
 */
export const GalleryLightboxTitle = ({
  index,
  total,
  labels,
  styles,
}: GalleryLightboxTitleProps) => {
  const [, childProps] = useBlock(galleryLightbox, {}, { styles });
  const counter = labels.counter
    .replace("{current}", String(index + 1))
    .replace("{total}", String(total));

  return (
    <span aria-live="polite">
      <span {...childProps("visuallyHidden")}>{labels.image}</span> {counter}
    </span>
  );
};
