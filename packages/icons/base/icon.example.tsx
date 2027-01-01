import { createIcon } from "./create-icon.js";

const SquareIcon = createIcon(
  "SquareIcon",
  <rect x="4" y="4" width="16" height="16" rx="2" />,
);

/** An icon built with `createIcon`, at each size. Real icons come from the `@behivetech/icons.*` packages. */
export const IconSizes = () => (
  <>
    <SquareIcon size="sm" />
    <SquareIcon />
    <SquareIcon size="lg" />
    <SquareIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so it is announced as an image. */
export const NamedIcon = () => <SquareIcon titleAccess="Square" />;
