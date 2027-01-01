import { defineConfig, type Options } from "tsup";

// `clean` stays off in both builds: they run at the same time, and tsup removes every `.d.ts` of the folder when a
// build with `clean` writes its types, the other build's among them. The `build` script empties `dist` first.
const shared: Options = {
  clean: false,
  format: ["cjs", "esm"],
  dts: true,
  sourcemap: true,
  // optional peers: never bundled, and `react-native` is imported by the native entry only
  external: ["react", "react-native"],
};

/*
 * The native entry requires an optional peer in a `try` (`safe-area.native.ts`). esbuild's ESM output would
 * rewrite that call to its `__require` shim, which Metro does not see as a dependency. So esbuild is told to call
 * `require` by a name it knows nothing about, and the name is written back in what it built. Both names are seven
 * letters, so the source map's columns hold.
 */
const keepRequire: Options = {
  esbuildOptions: (options) => {
    options.define = { ...options.define, require: "REQUIRE" };
  },
  plugins: [
    {
      name: "restore-require",
      renderChunk: (code) => ({
        code: code.replace(/\bREQUIRE\(/g, "require("),
      }),
    },
  ],
};

export default defineConfig([
  {
    ...shared,
    ...keepRequire,
    // `native` is the `./native` subpath, which native renderers import; `index` never imports it
    entry: ["src/index.ts", "src/native.ts", "src/tokens.ts"],
  },
  {
    ...shared,
    // The `./build` subpath (the tables and checks of the build tools), bundled on its own. In one build with
    // the entries above, the ESM output would put what both use in a shared file and export it from there
    // for this entry, and a bundler keeps every export of a file a page loads: the tables would be in every
    // page again. On its own it has a copy, and the run-time files export only what a renderer imports.
    entry: ["src/build.ts"],
  },
]);
