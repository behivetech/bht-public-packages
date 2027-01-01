import { type SVGAttributes } from "react";

import "./qr-code.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { qrCode } from "./qr-code.block.web";
import {
  QR_CODE_MIN_SIZE,
  QR_DEFAULT_MARGIN,
  QR_DEFAULT_SIZE,
  QR_INVALID_INSET,
  QR_INVALID_VIEWBOX,
  layoutQr,
} from "./qr-layout.js";
import { type QrErrorCorrection } from "./qr-path.js";

export type { QrErrorCorrection } from "./qr-path.js";
export { QR_CODE_MIN_SIZE };

export interface QrCodeProps extends Omit<
  SVGAttributes<SVGSVGElement>,
  "children" | "role" | "aria-label" | "width" | "height" | "viewBox"
> {
  /** The text the code encodes, usually a full URL. An empty or too-long value renders the invalid box instead. */
  value: string;
  /**
   * The image's accessible name, read by screen readers. Required and never
   * defaulted, so it goes through your i18n layer; the address the code
   * encodes is a good name.
   */
  label: string;
  /** Rendered width and height in rem. Never below 6 (1 in), the smallest size that scans reliably. Defaults to `10`. */
  size?: number;
  /** Error correction: `L` 7%, `M` 15%, `Q` 25%, `H` 30% of the code can be damaged. Defaults to `M`. */
  errorCorrection?: QrErrorCorrection;
  /** Quiet zone in modules, drawn in the white plate. Rounded down to a whole number and never below 0. Scanners need 4; `0` is for cases where the surroundings already leave the space. Defaults to `4`. */
  margin?: number;
  /** Additional class names to merge with the component root element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof qrCode>;
}

/**
 * A QR code drawn as inline SVG: one white plate and one path of black
 * modules, rendered synchronously so it works on the server. The colors are
 * fixed on purpose; inverted or tinted codes fail on many scanners, so the
 * code is black on white in Light, Dark and print. If the value cannot be
 * encoded, a dashed box of the same size takes its place.
 */
export const QrCode = ({
  value,
  label,
  size = QR_DEFAULT_SIZE,
  errorCorrection = "M",
  margin = QR_DEFAULT_MARGIN,
  className,
  styles,
  ...rest
}: QrCodeProps) => {
  const { geometry, side, sideLength } = layoutQr(
    value,
    size,
    errorCorrection,
    margin,
  );
  const [rootProps, childProps] = useBlock(
    qrCode,
    { invalid: geometry === null },
    { className, styles },
  );

  return (
    <svg
      {...rest}
      {...rootProps}
      role="img"
      aria-label={label}
      width={`${sideLength}rem`}
      height={`${sideLength}rem`}
      viewBox={`0 0 ${side} ${side}`}
      shapeRendering="crispEdges"
    >
      {geometry ? (
        <>
          <rect
            {...childProps("plate")}
            fill="white"
            width={side}
            height={side}
          />
          <path {...childProps("modules")} fill="black" d={geometry.path} />
        </>
      ) : (
        <rect
          {...childProps("error")}
          x={QR_INVALID_INSET}
          y={QR_INVALID_INSET}
          width={QR_INVALID_VIEWBOX - QR_INVALID_INSET * 2}
          height={QR_INVALID_VIEWBOX - QR_INVALID_INSET * 2}
        />
      )}
    </svg>
  );
};
