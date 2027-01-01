import { beforeAll } from "vitest";
import { render, screen, type RenderResult } from "@testing-library/react";
import { Gallery, type GalleryProps } from "../gallery.js";

export const IMAGES = [
  {
    src: "/a.jpg",
    alt: "Living room",
    width: 1200,
    height: 800,
    caption: "Living room with the mural",
  },
  { src: "/b.jpg", alt: "Kitchen", width: 800, height: 1200 },
  {
    src: "/c.jpg",
    alt: "Garden",
    width: 1000,
    height: 1000,
    caption: "The garden at dusk",
  },
  { src: "/d.jpg", alt: "Porch", width: 1200, height: 800 },
];

export const renderGallery = (
  props: Partial<GalleryProps> = {},
): RenderResult => render(<Gallery images={IMAGES} {...props} />);

export const getDialog = () => screen.getByRole("dialog");

/**
 * jsdom never loads images, so `complete` and `naturalWidth` are stubbed: an
 * image has finished only when its src says it broke before React attached.
 * Call it once at the top of a spec file.
 */
export const stubImageLoading = () => {
  beforeAll(() => {
    Object.defineProperty(HTMLImageElement.prototype, "complete", {
      configurable: true,
      get(this: HTMLImageElement) {
        return this.src.endsWith("/broken.jpg");
      },
    });
    Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", {
      configurable: true,
      get: () => 0,
    });
  });
};
