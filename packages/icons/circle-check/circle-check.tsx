import { createIcon } from "@behivetech/icons.base";

/** The circle check icon: a stroke glyph on a 24 by 24 grid that inherits the text color. */
export const CircleCheckIcon = /*#__PURE__*/ createIcon(
  "CircleCheckIcon",
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </>,
);

export default CircleCheckIcon;
