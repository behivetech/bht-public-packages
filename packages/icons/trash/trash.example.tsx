import { TrashIcon } from "./trash.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const TrashIconSizes = () => (
  <>
    <TrashIcon size="sm" />
    <TrashIcon />
    <TrashIcon size="lg" />
    <TrashIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedTrashIcon = () => <TrashIcon titleAccess="Trash" />;
