import { PlusIcon } from "./plus.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const PlusIconSizes = () => (
  <>
    <PlusIcon size="sm" />
    <PlusIcon />
    <PlusIcon size="lg" />
    <PlusIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedPlusIcon = () => <PlusIcon titleAccess="Plus" />;
