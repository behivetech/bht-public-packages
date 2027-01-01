import { createIcon } from "@behivetech/icons.base";

/** The circle help icon: a stroke glyph on a 24 by 24 grid that inherits the text color. */
export const CircleHelpIcon = /*#__PURE__*/ createIcon(
  "CircleHelpIcon",
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <path d="M12 17h.01" />
  </>,
);

export default CircleHelpIcon;
