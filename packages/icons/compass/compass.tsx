import { createIcon } from "@behivetech/icons.base";

/** The compass icon: a stroke glyph on a 24 by 24 grid that inherits the text color. */
export const CompassIcon = /*#__PURE__*/ createIcon(
  "CompassIcon",
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />
  </>,
);

export default CompassIcon;
