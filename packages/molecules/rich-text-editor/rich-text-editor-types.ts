/*
 * The public types of the editor that need nothing from TipTap, in one module with no imports, so the native
 * renderer declares them without reading the editor's modules (which add commands to TipTap's types).
 */

/** A group of controls the `features` prop can switch on or off. */
export type RichTextEditorFeature =
  | "bold"
  | "italic"
  | "heading"
  | "bulletList"
  | "orderedList"
  | "blockquote"
  | "link"
  | "image";

/** What `onInsertImage` resolves to: a full description, or just the address. */
export interface RichTextImage {
  /** Image address */
  src: string;
  /** Alternative text; WCAG 1.1.1 needs it for any image that carries meaning */
  alt: string;
  /** Stored width in pixels, which stops layout shift */
  width?: number;
  /** Stored height in pixels */
  height?: number;
}

/** What `onInsertImage` may return: an image, a bare address, or nothing to cancel. */
export type InsertImageResult = RichTextImage | string | null | undefined;
