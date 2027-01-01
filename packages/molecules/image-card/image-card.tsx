import { type ElementType, type HTMLAttributes, type ReactNode } from "react";

import { Card, type CardHeadingLevel } from "@behivetech/atoms.card";
import "./image-card.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { imageCard } from "./image-card.block.web";
import {
  ImageCardMedia,
  type ImageCardAspectRatio,
} from "./image-card-media.js";

export type { ImageCardAspectRatio };

export interface ImageCardProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "onSelect"
> {
  /**
   * The image, or any node that holds one (`next/image` with `fill` works).
   * Give the image its descriptive `alt`. If an `<img>` inside fails to load,
   * including before hydration, the media box swaps it for an image icon at
   * the same aspect ratio, labeled with `unavailableLabel` and the alt text.
   * A new `src` on the image clears the failure, but only when `media` is the
   * image element itself (an `<img>` or `next/image`). If `media` is a wrapper
   * or a `<picture>`, give the card a `key` that changes with the image.
   * When `media` is one element, the card adds its fill-the-box class to it
   * (merged with your own `className`), so the element must pass `className`
   * on to the image it draws (`<img>` and `next/image` do). A `<picture>` or a
   * wrapper gets the class on itself, and styles its own image.
   */
  media: ReactNode;
  /** Card title, clamped at two lines. It names the link when `href` is set. */
  title: ReactNode;
  /** Optional line under the title, clamped at one line */
  subtitle?: ReactNode;
  /** Optional row on the card's bottom edge (a price, a status badge); keep it non-interactive */
  meta?: ReactNode;
  /**
   * Makes the whole card one link, named by the title. Omit for a static card
   * with no hover and no focus stop.
   */
  href?: string;
  /**
   * Component that renders the link, for client-side routing (pass `next/link`).
   * Receives `href` and `className`. Defaults to a plain `a`.
   */
  linkComponent?: ElementType;
  /** Label for the failed-image fallback, read before the image's alt text. Defaults to "Image unavailable"; pass your translation. */
  unavailableLabel?: string;
  /** Aspect ratio of the media box, held before the image loads. Defaults to `4/5`. */
  aspectRatio?: ImageCardAspectRatio;
  /** Which heading tag (`h1`-`h6`) wraps the title. Defaults to `3`. */
  headingLevel?: CardHeadingLevel;
  /** Additional class names to merge with the component root element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof imageCard>;
}

const DEFAULT_UNAVAILABLE_LABEL = "Image unavailable";

/**
 * A card with an image on top and a title, subtitle and meta row below. It
 * composes `atoms.card` with no padding, so fill, border and corners are
 * Card's. With `href` the whole card is one link named by the title.
 */
export const ImageCard = ({
  media,
  title,
  subtitle,
  meta,
  href,
  linkComponent: LinkTag = "a",
  unavailableLabel = DEFAULT_UNAVAILABLE_LABEL,
  aspectRatio = "4/5",
  headingLevel = 3,
  className,
  styles,
  ...rest
}: ImageCardProps) => {
  const HeadingTag = `h${headingLevel}` as ElementType;
  const isLinked = href !== undefined;

  const [rootProps, childProps] = useBlock(
    imageCard,
    { linked: isLinked },
    { className, styles },
  );

  return (
    <Card {...rest} {...rootProps} padding="none">
      <div {...childProps("content")}>
        <ImageCardMedia
          media={media}
          unavailableLabel={unavailableLabel}
          aspectRatio={aspectRatio}
        />
        <div {...childProps("body")}>
          <HeadingTag {...childProps("title")}>
            {isLinked ? (
              <LinkTag href={href} {...childProps("link")}>
                {title}
              </LinkTag>
            ) : (
              title
            )}
          </HeadingTag>
          {subtitle !== undefined && (
            <p {...childProps("subtitle")}>{subtitle}</p>
          )}
          {meta !== undefined && <div {...childProps("meta")}>{meta}</div>}
        </div>
      </div>
    </Card>
  );
};
