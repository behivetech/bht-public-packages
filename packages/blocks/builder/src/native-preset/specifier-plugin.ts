import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  NATIVE_SOURCE_EXTENSIONS,
  NATIVE_SPECIFIER_PLUGIN,
} from "../constants.js";

/**
 * The part of esbuild's plugin API this plugin uses, written out so the preset needs neither esbuild nor tsup
 * installed to be read: both are optional peers, and the plugin is what each hands to its own plugin list.
 */
export interface NativeResolvePlugin {
  readonly name: string;
  setup(build: {
    onResolve(
      options: { filter: RegExp },
      callback: (args: {
        path: string;
        resolveDir: string;
      }) => { path: string } | undefined,
    ): void;
  }): void;
}

const RELATIVE_JS_SPECIFIER = /^\.\.?\/.*\.js$/;

/**
 * esbuild applies `resolveExtensions` only to a specifier with no extension, and resolves a relative `./x.js`
 * to `./x.tsx` by the TypeScript rule, so an `index.ts` that writes `export { Button } from "./button.js"` would
 * bundle the web component into the native bundle. For a relative `.js` specifier this plugin looks for the
 * `.native.tsx` or `.native.ts` file of the same stem first, as Metro does for an extensionless one.
 */
export const nativeJsSpecifierPlugin: NativeResolvePlugin = {
  name: NATIVE_SPECIFIER_PLUGIN,
  setup(build) {
    build.onResolve({ filter: RELATIVE_JS_SPECIFIER }, (args) => {
      const stem = join(args.resolveDir, args.path.replace(/\.js$/, ""));
      const native = NATIVE_SOURCE_EXTENSIONS.map(
        (extension) => `${stem}${extension}`,
      ).find((file) => existsSync(file));

      return native ? { path: native } : undefined;
    });
  },
};
