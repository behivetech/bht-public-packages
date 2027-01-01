import { createIcon } from "@behivetech/icons.base";

/** The image icon: a stroke glyph on a 24 by 24 grid that inherits the text color. */
export const ImageIcon = /*#__PURE__*/ createIcon(
  "ImageIcon",
  <>
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <path d="M21 15l-5-5L5 21" />
  </>,
);

export default ImageIcon;
