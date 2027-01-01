import { StickyNoteIcon } from "./sticky-note.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const StickyNoteIconSizes = () => (
  <>
    <StickyNoteIcon size="sm" />
    <StickyNoteIcon />
    <StickyNoteIcon size="lg" />
    <StickyNoteIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedStickyNoteIcon = () => (
  <StickyNoteIcon titleAccess="Sticky Note" />
);
