import { FileTextIcon } from "./file-text.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const FileTextIconSizes = () => (
  <>
    <FileTextIcon size="sm" />
    <FileTextIcon />
    <FileTextIcon size="lg" />
    <FileTextIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedFileTextIcon = () => <FileTextIcon titleAccess="File Text" />;
