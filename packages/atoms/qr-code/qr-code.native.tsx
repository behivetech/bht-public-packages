import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { useMemo } from "react";
import {
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Svg, { Path, Rect, type SvgProps } from "react-native-svg";
import { qrCode } from "./qr-code.block.native";
import {
  QR_CODE_MIN_SIZE,
  QR_DEFAULT_MARGIN,
  QR_DEFAULT_SIZE,
  QR_INVALID_INSET,
  QR_INVALID_VIEWBOX,
  layoutQr,
} from "./qr-layout";
import type { QrErrorCorrection } from "./qr-path";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { QrErrorCorrection } from "./qr-path";
export { QR_CODE_MIN_SIZE };

/** One rem in density-independent pixels, the unit `size` is written in. */
const REM_DP = 16;
/** The dash of the invalid box's outline, in viewBox units like the web's. */
const INVALID_DASH = "4 4";
const INVALID_STROKE_WIDTH = 1;

export interface QrCodeProps extends Omit<
  SvgProps,
  | "style"
  | "children"
  | "role"
  | "color"
  | "width"
  | "height"
  | "viewBox"
  | "ref"
> {
  /** The text the code encodes, usually a full URL. An empty or too-long value renders the invalid box instead. */
  value: string;
  /**
   * The image's accessible name, read by screen readers. Required and never
   * defaulted, so it goes through your i18n layer; the address the code
   * encodes is a good name.
   */
  label: string;
  /** Rendered width and height in rem (16 dp each). Never below 6 (1 in), the smallest size that scans reliably. Defaults to `10`. */
  size?: number;
  /** Error correction: `L` 7%, `M` 15%, `Q` 25%, `H` 30% of the code can be damaged. Defaults to `M`. */
  errorCorrection?: QrErrorCorrection;
  /** Quiet zone in modules, drawn in the white plate. Rounded down to a whole number and never below 0. Scanners need 4; `0` is for cases where the surroundings already leave the space. Defaults to `4`. */
  margin?: number;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof qrCode>;
}

/**
 * The React Native renderer of QrCode: the same grid as the web one (`layoutQr`), drawn with react-native-svg as
 * one white plate and one path of black modules. The colors are fixed on purpose, as on the web. An unencodable
 * value draws the dashed invalid box (the web's `shapeRendering` has no react-native-svg prop; modules are whole units of the viewBox), and the image carries `label` as its accessible name.
 */
export const QrCode = ({
  value,
  label,
  size = QR_DEFAULT_SIZE,
  errorCorrection = "M",
  margin = QR_DEFAULT_MARGIN,
  style,
  styles,
  ...rest
}: QrCodeProps) => {
  const { geometry, side, sideLength } = useMemo(
    () => layoutQr(value, size, errorCorrection, margin),
    [value, size, errorCorrection, margin],
  );
  const [rootProps, childProps] = useBlock(
    qrCode,
    { invalid: geometry === null },
    { style, styles },
  );
  const dp = sideLength * REM_DP;
  const errorStyle = StyleSheet.flatten(
    childProps("error").style as StyleProp<TextStyle>,
  );

  // Svg does not flatten an array style: the block's props go on with a flat one.
  const flatRoot = {
    ...rootProps,
    style: StyleSheet.flatten(rootProps.style as StyleProp<ViewStyle>),
  };

  return (
    <Svg
      {...rest}
      {...flatRoot}
      accessible
      role="img"
      accessibilityLabel={label}
      width={dp}
      height={dp}
      viewBox={`0 0 ${side} ${side}`}
    >
      {geometry ? (
        <>
          <Rect fill="white" width={side} height={side} />
          <Path fill="black" d={geometry.path} />
        </>
      ) : (
        <Rect
          x={QR_INVALID_INSET}
          y={QR_INVALID_INSET}
          width={QR_INVALID_VIEWBOX - QR_INVALID_INSET * 2}
          height={QR_INVALID_VIEWBOX - QR_INVALID_INSET * 2}
          fill="none"
          stroke={errorStyle?.color}
          strokeWidth={INVALID_STROKE_WIDTH}
          strokeDasharray={INVALID_DASH}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </Svg>
  );
};
