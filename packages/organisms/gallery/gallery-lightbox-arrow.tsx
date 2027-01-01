import { Button } from "@behivetech/atoms.button";
import { ArrowLeftIcon } from "@behivetech/icons.arrow-left";
import { ArrowRightIcon } from "@behivetech/icons.arrow-right";
import { type GalleryLabels, type LightboxSteps } from "./gallery-types.js";
import "./gallery-lightbox.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { galleryLightbox } from "./gallery-lightbox.block.web";

type Direction = "previous" | "next";

const ENABLED: Record<Direction, (nav: LightboxSteps) => boolean> = {
  previous: (nav) => nav.canGoPrevious,
  next: (nav) => nav.canGoNext,
};

const STEP: Record<Direction, (nav: LightboxSteps) => () => void> = {
  previous: (nav) => nav.goPrevious,
  next: (nav) => nav.goNext,
};

const ICONS: Record<Direction, typeof ArrowLeftIcon> = {
  previous: ArrowLeftIcon,
  next: ArrowRightIcon,
};

export interface GalleryLightboxArrowProps {
  /** Which way the button steps */
  direction: Direction;
  labels: GalleryLabels;
  /** What the lightbox can step to; Previous is off on the first image, Next on the last */
  nav: LightboxSteps;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof galleryLightbox>;
}

/** A Previous or Next button of the lightbox. */
export const GalleryLightboxArrow = ({
  direction,
  labels,
  nav,
  styles,
}: GalleryLightboxArrowProps) => {
  const [, childProps] = useBlock(galleryLightbox, {}, { styles });
  const Icon = ICONS[direction];

  return (
    <Button
      {...childProps(direction)}
      variant="secondary"
      size="lg"
      iconOnly
      aria-label={labels[direction]}
      disabled={!ENABLED[direction](nav)}
      onClick={STEP[direction](nav)}
    >
      <Icon />
    </Button>
  );
};
