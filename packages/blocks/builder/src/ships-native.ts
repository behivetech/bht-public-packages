import { blocksConfigOf } from "./blocks-config.js";

/**
 * Whether the package a block file belongs to ships a native build. It does unless the nearest
 * `package.json` says `"blocks": { "native": false }`: a web-only package (a Next app's local component)
 * gets the CSS and the web module, never a `<name>.block.native.ts` that imports `react-native`. Build, watch and check
 * all read it, so a web-only package is never called stale for a native file it does not have.
 */
export const shipsNative = (file: string): boolean =>
  blocksConfigOf(file).native !== false;
