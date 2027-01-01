import {
  buildQrGeometry,
  type QrErrorCorrection,
  type QrGeometry,
} from "./qr-path";

/** One inch at the default root size; a code smaller than this fails on many phones. */
export const QR_CODE_MIN_SIZE = 6;
export const QR_DEFAULT_SIZE = 10;
export const QR_DEFAULT_MARGIN = 4;
/** The side of the invalid box's viewBox, and the inset of its dashed outline. */
export const QR_INVALID_VIEWBOX = 8;
export const QR_INVALID_INSET = 0.5;

/** What both renderers draw: the encoded grid (or none), the quiet zone, the viewBox side and the rendered side in rem. */
export interface QrLayout {
  /** The modules, or `null` when the value cannot be encoded and the invalid box takes its place */
  geometry: QrGeometry | null;
  /** The quiet zone in whole modules, never below 0 */
  quietZone: number;
  /** The viewBox's side, in module units */
  side: number;
  /** The rendered width and height in rem, never below `QR_CODE_MIN_SIZE` */
  sideLength: number;
}

/**
 * Encodes the value and works out the sizes the web and the native renderer share, so they cannot disagree on the
 * grid, the quiet zone or the smallest scannable size.
 *
 * @param value - The text to encode
 * @param size - Requested width and height in rem
 * @param errorCorrection - Redundancy level
 * @param margin - Quiet zone in modules; rounded down and clamped at 0
 * @returns The layout; `geometry` is `null` when the value cannot be encoded
 */
export const layoutQr = (
  value: string,
  size: number,
  errorCorrection: QrErrorCorrection,
  margin: number,
): QrLayout => {
  // Clamped once, so the path offset and the viewBox always agree.
  const quietZone = Math.max(Math.trunc(margin) || 0, 0);
  let geometry: QrGeometry | null = null;

  try {
    geometry = buildQrGeometry(value, errorCorrection, quietZone);
  } catch {
    // An unencodable value shows the invalid box; throwing would break the whole render.
    geometry = null;
  }

  return {
    geometry,
    quietZone,
    side: geometry ? geometry.moduleCount + quietZone * 2 : QR_INVALID_VIEWBOX,
    sideLength: Math.max(size, QR_CODE_MIN_SIZE),
  };
};
