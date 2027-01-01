// The encoder's own module, not the package entry: the entry loads its server half (files, streams, canvas), which a
// React Native bundle cannot resolve, and this file is shared by the web and the native renderer.
import { create } from "qrcode/lib/core/qrcode.js";

/** The error correction levels the encoder accepts, weakest to strongest. */
// Declared here, not aliased from the encoder: qrcode ships no types, so an alias would leak an unresolvable import into the published declarations.
export type QrErrorCorrection = "L" | "M" | "Q" | "H";

/** What the SVG needs to draw one code: the grid size and a single path of dark modules. */
export interface QrGeometry {
  /** Modules per side, quiet zone excluded */
  moduleCount: number;
  /** SVG path data; every dark run is one rectangle in module units */
  path: string;
}

/**
 * Encodes `value` and turns the module matrix into path data. Adjacent dark
 * modules in a row merge into one rectangle, which keeps the markup small
 * enough to server-render for a sheet of cards.
 *
 * @param value - The text to encode
 * @param errorCorrection - Redundancy level; higher survives more damage
 * @param margin - Quiet-zone width in modules, added around the grid
 * @returns The grid size and the path, or throws when the value cannot be encoded
 */
export const buildQrGeometry = (
  value: string,
  errorCorrection: QrErrorCorrection,
  margin: number,
): QrGeometry => {
  const { modules } = create(value, { errorCorrectionLevel: errorCorrection });
  const { size } = modules;
  const rects: string[] = [];

  for (let row = 0; row < size; row += 1) {
    let runStart = -1;
    for (let col = 0; col <= size; col += 1) {
      const isDark = col < size && Boolean(modules.get(row, col));
      if (isDark && runStart < 0) {
        runStart = col;
      } else if (!isDark && runStart >= 0) {
        const width = col - runStart;
        rects.push(
          `M${runStart + margin} ${row + margin}h${width}v1h-${width}z`,
        );
        runStart = -1;
      }
    }
  }

  return { moduleCount: size, path: rects.join("") };
};

/**
 * Whether `value` fits in a code at the given error correction. Lets a
 * consumer such as a card hide the printed address when the code itself shows
 * the invalid box.
 *
 * @param value - The text to encode
 * @param errorCorrection - Redundancy level, `M` by default as in QrCode
 * @returns `true` when the value can be encoded
 */
export const canEncodeQr = (
  value: string,
  errorCorrection: QrErrorCorrection = "M",
): boolean => {
  let isEncodable = true;
  try {
    create(value, { errorCorrectionLevel: errorCorrection });
  } catch {
    isEncodable = false;
  }
  return isEncodable;
};
