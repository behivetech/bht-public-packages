import { type ReactNode } from "react";

/**
 * One image in the grid and the lightbox. A tile keeps the image's ratio up to
 * about 3:1 (height over width): the row span is capped at 150 rows, so a taller
 * image is cropped to that height in its thumbnail (`object-fit: cover`). The
 * lightbox always shows the whole image.
 */
export interface GalleryImage {
  /** Image URL */
  src: string;
  /** Required: names the thumbnail button and the lightbox image */
  alt: string;
  /** Intrinsic width in px; with `height` it fixes the tile's shape before the image loads */
  width: number;
  /** Intrinsic height in px. Past about 3 times the width the thumbnail crops the image */
  height: number;
  /** Shown under the image in the lightbox only; never over a thumbnail */
  caption?: string;
}

/** The breakpoints `columns` is set for: below 48rem, from 48rem, from 64rem. */
export type GalleryBreakpoint = "xs" | "md" | "lg";

/** Column counts per breakpoint: `xs` below 48rem, `md` from 48rem, `lg` from 64rem */
export type GalleryColumnsConfig = Partial<Record<GalleryBreakpoint, number>>;

/** A column count for every width, or a count per breakpoint. */
export type GalleryColumns = number | GalleryColumnsConfig;

export interface GalleryRenderImageOptions {
  /** Where the image is drawn */
  context: "thumbnail" | "lightbox";
  /** A ready-made `sizes` string for that context, to pass to `next/image` */
  sizes: string;
}

/** Draws an image; an app passes `next/image` here. */
export type GalleryRenderImage = (
  image: GalleryImage,
  options: GalleryRenderImageOptions,
) => ReactNode;

/** Every text the gallery shows or announces, so an app can translate them. */
export interface GalleryLabels {
  /** Lightbox close button name */
  close: string;
  /** Lightbox previous button name */
  previous: string;
  /** Lightbox next button name */
  next: string;
  /** Visually hidden word before the counter, so the dialog reads "Image 4 of 12" */
  image: string;
  /** Counter text; `{current}` and `{total}` are replaced */
  counter: string;
  /** Spinner name while the lightbox image loads */
  loading: string;
  /** Text on a thumbnail whose image failed */
  unavailable: string;
  /** Text in the lightbox when the image failed */
  failed: string;
}

/** What the lightbox needs to step between images. */
export interface LightboxNavOptions {
  /** The image showing */
  index: number;
  /** How many images there are */
  total: number;
  /** Called with the index to show next */
  onIndexChange: (index: number) => void;
}

/** What the lightbox can step to from the image showing; it does not wrap. */
export interface LightboxSteps {
  /** False on the first image */
  canGoPrevious: boolean;
  /** False on the last image */
  canGoNext: boolean;
  /** Shows the previous image */
  goPrevious: () => void;
  /** Shows the next image */
  goNext: () => void;
}
