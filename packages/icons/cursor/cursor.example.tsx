import { CursorIcon } from "./cursor.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CursorIconSizes = () => (
  <>
    <CursorIcon size="sm" />
    <CursorIcon />
    <CursorIcon size="lg" />
    <CursorIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCursorIcon = () => <CursorIcon titleAccess="Cursor" />;
