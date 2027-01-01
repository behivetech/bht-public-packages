import { ItalicIcon } from "./italic.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ItalicIconSizes = () => (
  <>
    <ItalicIcon size="sm" />
    <ItalicIcon />
    <ItalicIcon size="lg" />
    <ItalicIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedItalicIcon = () => <ItalicIcon titleAccess="Italic" />;
