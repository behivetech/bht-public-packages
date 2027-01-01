import { createIcon } from "@behivetech/icons.base";

/** The circle alert icon: a stroke glyph on a 24 by 24 grid that inherits the text color. */
export const CircleAlertIcon = /*#__PURE__*/ createIcon(
  "CircleAlertIcon",
  <>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" x2="12" y1="8" y2="12" />
    <line x1="12" x2="12.01" y1="16" y2="16" />
  </>,
);

export default CircleAlertIcon;
