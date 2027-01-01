import type { Options } from "tsup";
import { NATIVE_RESOLVE_EXTENSIONS } from "../constants.js";
import { emitNativeDeclarations } from "./declarations.js";
import { namedEntries, type NativeEntry } from "./entry-names.js";
import {
  nativeJsSpecifierPlugin,
  type NativeResolvePlugin,
} from "./specifier-plugin.js";

export type { NativeEntry } from "./entry-names.js";

/** The part of esbuild's options the native pass sets, for a build that calls esbuild itself. */
export interface NativeEsbuildOptions {
  readonly resolveExtensions: string[];
  readonly plugins: NativeResolvePlugin[];
  readonly external: string[];
  readonly loader: Record<string, "empty">;
}

/**
 * The esbuild options of the native bundle, for a library that calls esbuild itself: the `.native.*`-first
 * resolution, the plugin for relative `.js` specifiers, `react-native` left external and no stylesheet (a
 * native renderer imports none, and the web build owns `dist/index.css`). Spread it into esbuild's options and
 * call `emitNativeDeclarations` once the bundle is written.
 */
export const nativeEsbuildOptions = (): NativeEsbuildOptions => ({
  resolveExtensions: [...NATIVE_RESOLVE_EXTENSIONS],
  plugins: [nativeJsSpecifierPlugin],
  external: ["react-native"],
  loader: { ".css": "empty", ".scss": "empty" },
});

/**
 * The entry of the native bundle: an object entry keeps its output names with `.native` added
 * (`{ index: "src/index.ts" }` builds `index.native.js`, `{ "rich-text": "src/x.ts" }` builds
 * `rich-text.native.js`); a list of files names each by its path without the extension.
 *
 * @param entry The package's `entry`.
 * @param only The entry names `native` lists, or `undefined` for every entry (`native: true`). A package with
 * an entry that has no place on a phone (a server-side one) lists the others, so no unused bundle is built.
 * @throws when `only` is empty or names an entry the package does not have: a typo would build nothing, silently.
 */
export function nativeEntries(
  entry: NativeEntry,
  only?: readonly string[],
): Record<string, string> {
  const named = namedEntries(entry);
  const names = named.map(([name]) => name);
  const unknown = (only ?? []).find((name) => !names.includes(name));

  if (only && only.length === 0) {
    throw new Error(
      "nativePassConfig: `native` is an empty list; name the entries to build for React Native, or pass `true` for all of them.",
    );
  }
  if (unknown !== undefined) {
    throw new Error(
      `nativePassConfig: \`native\` names the entry "${unknown}", which \`entry\` does not have (it has: ${names.join(", ")}).`,
    );
  }

  return Object.fromEntries(
    named
      .filter(([name]) => !only || only.includes(name))
      .map(([name, file]) => [`${name}.native`, file]),
  );
}

/** What the web passes start from, which the native pass shares. */
export interface NativePassBase {
  readonly entry: NativeEntry;
  readonly external: readonly string[];
  readonly plugins: NonNullable<Options["plugins"]>;
  readonly esbuildPlugins: NonNullable<Options["esbuildPlugins"]>;
}

/**
 * The tsup config of the native pass (run last, after the web passes): the package's own tsup options carry
 * over (`define`, `target`, `noExternal`, its own `plugins` and `esbuildPlugins`, its `esbuildOptions`), except
 * what makes it the native bundle. The web passes' stylesheet plugin and client-entry plugin are not part of it.
 * The pass writes `dist/index.native.js` (one `<name>.native.js` per entry) and, once built, the native
 * declarations of the entries in `dist/native/`, which `exports["."]["react-native"].types` names.
 *
 * @param own The package's own options, less the ones the caller's preset takes for itself.
 * @param base What the web passes start from: their `entry` and `external`, and the package's own `plugins` and
 * `esbuildPlugins`.
 * @param native The package's `native` option: `true`, or the names of the entries to build.
 */
export function nativePassConfig(
  own: Partial<Options>,
  { entry, external, plugins, esbuildPlugins }: NativePassBase,
  native: boolean | readonly string[],
): Options {
  const { entry: ownEntry, esbuildOptions: ownEsbuildOptions, ...rest } = own;
  const nativeEntry = nativeEntries(
    (ownEntry as NativeEntry | undefined) ?? entry,
    Array.isArray(native) ? (native as readonly string[]) : undefined,
  );
  const esbuild = nativeEsbuildOptions();

  return {
    ...rest,
    entry: nativeEntry,
    format: ["esm"],
    // the declarations are `dist/native/` (see `emitNativeDeclarations`), written once the bundle is built
    dts: false,
    onSuccess: async () => {
      // the declarations are named as the entries are (`index`), whatever folder their source is in
      emitNativeDeclarations(
        process.cwd(),
        Object.fromEntries(
          Object.entries(nativeEntry).map(([name, file]) => [
            name.replace(/\.native$/, ""),
            file,
          ]),
        ),
      );
    },
    clean: false,
    sourcemap: false,
    injectStyle: false,
    plugins,
    esbuildPlugins: [
      ...esbuildPlugins,
      ...(esbuild.plugins as unknown as NonNullable<Options["esbuildPlugins"]>),
    ],
    // no stylesheet: `dist/index.css` is the web passes', and a native renderer imports none
    loader: { ...rest.loader, ...esbuild.loader },
    external: [...external, ...esbuild.external, ...(rest.external ?? [])],
    esbuildOptions: (options, context) => {
      ownEsbuildOptions?.(options, context);
      options.resolveExtensions = esbuild.resolveExtensions;
    },
  };
}
