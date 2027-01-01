import { createIcon } from "@behivetech/icons.base";

/** The info icon: a stroke glyph on a 24 by 24 grid that inherits the text color. */
export const InfoIcon = /*#__PURE__*/ createIcon(
  "InfoIcon",
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </>,
);

export default InfoIcon;
