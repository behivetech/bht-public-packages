/*
 * The `./native-preset` subpath of `@behivetech/blocks.builder`: the native bundle pass a block library runs
 * after its web build, for tsup (`nativePassConfig`) or for esbuild itself (`nativeEsbuildOptions`), and the
 * native declarations (`emitNativeDeclarations`). It reads the package's own sources only; tsup and esbuild
 * are optional peers of the builder and are never imported here at run time.
 */
export {
  emitNativeDeclarations,
  nativeTwin,
  type NativeDeclarationEntries,
} from "./declarations.js";
export {
  nativeEntries,
  nativeEsbuildOptions,
  nativePassConfig,
  type NativeEntry,
  type NativeEsbuildOptions,
  type NativePassBase,
} from "./pass.js";
export {
  nativeJsSpecifierPlugin,
  type NativeResolvePlugin,
} from "./specifier-plugin.js";
