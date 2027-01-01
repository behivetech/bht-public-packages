import { useRef } from "react";

import { GalleryLightboxArrow } from "./gallery-lightbox-arrow.js";
import { GalleryLightboxStage } from "./gallery-lightbox-stage.js";
import {
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
  type LightboxNavOptions,
  type LightboxSteps,
} from "./gallery-types.js";
import { useStrandedFocus } from "./use-stranded-focus.js";
import "./gallery-lightbox.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { galleryLightbox } from "./gallery-lightbox.block.web";

// Previous and Next exist unless the image showing is the first or the last.
const getSteps = ({
  index,
  total,
  onIndexChange,
}: LightboxNavOptions): LightboxSteps => ({
  canGoPrevious: index > 0,
  canGoNext: index < total - 1,
  goPrevious: () => onIndexChange(index - 1),
  goNext: () => onIndexChange(index + 1),
});

export interface GalleryLightboxBodyProps {
  image: GalleryImage;
  /** Its position in `images[]` */
  index: number;
  /** How many images there are */
  total: number;
  labels: GalleryLabels;
  renderImage: GalleryRenderImage;
  onIndexChange: (index: number) => void;
  /** The id the dialog's `aria-describedby` points at */
  captionId: string;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof galleryLightbox>;
}

/** What sits inside the lightbox dialog: Previous, the image, Next and the caption. */
export const GalleryLightboxBody = ({
  image,
  index,
  total,
  labels,
  renderImage,
  onIndexChange,
  captionId,
  styles,
}: GalleryLightboxBodyProps) => {
  const [rootProps, childProps] = useBlock(galleryLightbox, {}, { styles });
  const rootRef = useRef<HTMLDivElement | null>(null);
  const nav = getSteps({ index, total, onIndexChange });

  useStrandedFocus(rootRef, nav.canGoPrevious, nav.canGoNext);

  return (
    <div ref={rootRef} {...rootProps}>
      <GalleryLightboxArrow direction="previous" labels={labels} nav={nav} />
      <GalleryLightboxStage
        image={image}
        index={index}
        labels={labels}
        renderImage={renderImage}
        canGoPrevious={nav.canGoPrevious}
        canGoNext={nav.canGoNext}
        onPrevious={nav.goPrevious}
        onNext={nav.goNext}
      />
      <GalleryLightboxArrow direction="next" labels={labels} nav={nav} />
      {image.caption && (
        <p id={captionId} {...childProps("caption")}>
          {image.caption}
        </p>
      )}
    </div>
  );
};
