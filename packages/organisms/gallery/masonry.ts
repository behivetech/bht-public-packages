import {
  type GalleryBreakpoint,
  type GalleryColumns,
  type GalleryImage,
} from "./gallery-types.js";

/** Columns per breakpoint when `columns` is not given. */
export const DEFAULT_COLUMNS: Record<GalleryBreakpoint, number> = {
  xs: 2,
  md: 3,
  lg: 4,
};

/** Most columns the grid lays out. */
export const MAX_COLUMNS = 8;

/**
 * Grid rows per column width (gallery.block.ts derives the row height from
 * it). More rows per column means a tile's height is closer to its image's
 * ratio, at the price of a bigger span number.
 */
export const ROWS_PER_COLUMN = 48;

/**
 * Rows added to every span to cover the vertical gap (a margin on the tile) at
 * typical column widths, so tile height stays within a few px of the ratio.
 */
export const GAP_ROWS = 2.4;

/** Most rows a tile spans: a taller image is cropped to that height in its thumbnail. */
export const MAX_SPAN = 150;

/**
 * Resolves the `columns` prop to a whole count per breakpoint. A number applies
 * everywhere; an object overrides the defaults per breakpoint.
 */
export const resolveColumns = (
  columns: GalleryColumns,
): Record<GalleryBreakpoint, number> => {
  const requested =
    typeof columns === "number"
      ? { xs: columns, md: columns, lg: columns }
      : { ...DEFAULT_COLUMNS, ...columns };

  return Object.fromEntries(
    Object.entries(requested).map(([breakpoint, count]) => [
      breakpoint,
      Math.min(MAX_COLUMNS, Math.max(1, Math.floor(count) || 1)),
    ]),
  ) as Record<GalleryBreakpoint, number>;
};

/**
 * How many grid rows a tile spans, from its image's height over width. Tiles of
 * different ratios then stack into columns with the grid's own auto-placement,
 * while the DOM stays in `images[]` order. An image with no ratio to read (a
 * width and a height of 0) spans one row.
 */
export const rowSpan = ({ width, height }: GalleryImage): number =>
  Math.min(
    MAX_SPAN,
    Math.max(1, Math.round((height / width) * ROWS_PER_COLUMN + GAP_ROWS) || 1),
  );

/**
 * The `sizes` string for a thumbnail, from the columns it will sit in (the
 * gutter is ignored, so it errs a little large).
 */
export const thumbnailSizes = (
  columns: Record<GalleryBreakpoint, number>,
): string => {
  const share = (count: number) => `${Math.round(100 / count)}vw`;

  return [
    `(min-width: 64rem) ${share(columns.lg)}`,
    `(min-width: 48rem) ${share(columns.md)}`,
    share(columns.xs),
  ].join(", ");
};
