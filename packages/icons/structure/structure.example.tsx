import { StructureIcon } from "./structure.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const StructureIconSizes = () => (
  <>
    <StructureIcon size="sm" />
    <StructureIcon />
    <StructureIcon size="lg" />
    <StructureIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedStructureIcon = () => (
  <StructureIcon titleAccess="Structure" />
);
