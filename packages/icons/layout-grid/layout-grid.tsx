import { createIcon } from "@behivetech/icons.base";

/** The layout grid icon: a stroke glyph on a 24 by 24 grid that inherits the text color. */
export const LayoutGridIcon = /*#__PURE__*/ createIcon(
  "LayoutGridIcon",
  <>
    <rect width="7" height="7" x="3" y="3" rx="1" />
    <rect width="7" height="7" x="14" y="3" rx="1" />
    <rect width="7" height="7" x="14" y="14" rx="1" />
    <rect width="7" height="7" x="3" y="14" rx="1" />
  </>,
);

export default LayoutGridIcon;
