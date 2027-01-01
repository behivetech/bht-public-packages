import { createIcon } from "@behivetech/icons.base";

/** The clock icon: a stroke glyph on a 24 by 24 grid that inherits the text color. */
export const ClockIcon = /*#__PURE__*/ createIcon(
  "ClockIcon",
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </>,
);

export default ClockIcon;
