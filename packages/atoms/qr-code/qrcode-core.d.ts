// The encoder ships no types: `qr-path.ts` imports its core module (see there), so the part it uses is declared here.
declare module "qrcode/lib/core/qrcode.js" {
  /** The module matrix of an encoded code: `get(row, col)` is truthy for a dark module. */
  export interface QrModules {
    size: number;
    get: (row: number, col: number) => number | boolean;
  }

  /** Encodes `data`; throws when it does not fit the largest code at the given error correction. */
  export function create(
    data: string,
    options: { errorCorrectionLevel: string },
  ): { modules: QrModules };
}
