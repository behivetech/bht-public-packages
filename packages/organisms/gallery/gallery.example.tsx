import { Gallery, type GalleryImage } from "./gallery.js";

// Inline SVG stand-ins so the examples need no network.
const placeholder = (hue: number, width: number, height: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="hsl(${hue} 80% 55%)"/></svg>`,
  )}`;

const SIZES = [
  [1200, 800],
  [800, 1200],
  [1000, 1000],
  [1200, 800],
  [800, 1000],
  [1200, 900],
  [900, 1200],
  [1200, 800],
] as const;

const IMAGES: GalleryImage[] = SIZES.map(([width, height], index) => ({
  src: placeholder(index * 45, width, height),
  alt: `Photo ${index + 1}`,
  width,
  height,
  caption: index % 2 === 0 ? `Caption for photo ${index + 1}` : undefined,
}));

/** The default grid: two columns on a phone, three from 48rem and four from 64rem. Tap a tile to open the lightbox. */
export const BasicGallery = () => <Gallery images={IMAGES} />;

/** A fixed number of columns at every width. */
export const ThreeColumns = () => <Gallery images={IMAGES} columns={3} />;

/** Columns per breakpoint: `xs` below 48rem, `md` from 48rem, `lg` from 64rem. */
export const ResponsiveColumns = () => (
  <Gallery images={IMAGES} columns={{ xs: 1, md: 2, lg: 5 }} />
);
