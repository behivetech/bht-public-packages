import { useId, type KeyboardEvent } from "react";
import { Modal } from "@behivetech/atoms.modal";
import {
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
  type LightboxNavOptions,
} from "./gallery-types.js";
import { GalleryLightboxBody } from "./gallery-lightbox-body.js";
import { GalleryLightboxTitle } from "./gallery-lightbox-title.js";

// Where each navigation key goes, given the current and last index.
const KEY_TARGETS: Record<string, (index: number, last: number) => number> = {
  ArrowLeft: (index) => index - 1,
  ArrowRight: (index) => index + 1,
  Home: () => 0,
  End: (_index, last) => last,
};

// The dialog's keydown handler: the target is clamped so it never wraps.
const getKeyHandler =
  ({ index, total, onIndexChange }: LightboxNavOptions) =>
  (event: KeyboardEvent<HTMLDivElement>) => {
    const last = total - 1;
    const target = KEY_TARGETS[event.key]?.(index, last);

    if (target !== undefined) {
      event.preventDefault();
      onIndexChange(Math.min(Math.max(target, 0), last));
    }
  };

export interface GalleryLightboxProps {
  /** The image showing */
  image: GalleryImage;
  /** Its position in `images[]` */
  index: number;
  /** How many images there are */
  total: number;
  labels: GalleryLabels;
  renderImage: GalleryRenderImage;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}

/**
 * The lightbox: a fullscreen `Modal` with a counter title, Close, the current
 * image with its caption, and Previous and Next. It does not wrap: Previous is
 * disabled on the first image and Next on the last. Arrow keys, Home and End
 * navigate from anywhere in the dialog; a swipe on the image does the same.
 */
export const GalleryLightbox = ({
  image,
  index,
  total,
  labels,
  renderImage,
  onIndexChange,
  onClose,
  onCloseAutoFocus,
}: GalleryLightboxProps) => {
  const captionId = useId();
  const handleKeyDown = getKeyHandler({ index, total, onIndexChange });
  const title = (
    <GalleryLightboxTitle index={index} total={total} labels={labels} />
  );

  return (
    <Modal
      size="fullscreen"
      closeLabel={labels.close}
      title={title}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
      onKeyDown={handleKeyDown}
      aria-describedby={image.caption ? captionId : undefined}
    >
      <GalleryLightboxBody
        image={image}
        index={index}
        total={total}
        labels={labels}
        renderImage={renderImage}
        onIndexChange={onIndexChange}
        captionId={captionId}
      />
    </Modal>
  );
};
