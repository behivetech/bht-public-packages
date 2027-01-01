import { PencilIcon } from "./pencil.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const PencilIconSizes = () => (
  <>
    <PencilIcon size="sm" />
    <PencilIcon />
    <PencilIcon size="lg" />
    <PencilIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedPencilIcon = () => <PencilIcon titleAccess="Pencil" />;
