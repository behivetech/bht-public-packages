import { spawnSync } from "node:child_process";
import { nativePassConfig } from "@behivetech/blocks.builder/native-preset";
import {
  CLIENT_DIRECTIVE,
  checkClientDirective,
  clientEntryPlugin,
  entryNames,
} from "./client-directive.mjs";

/** Set on the chained pass below so it builds one format and does not re-chain. */
const CHAINED_FORMAT = "BHT_BUILD_FORMAT";

/** The value of `CHAINED_FORMAT` for the pass that builds the React Native bundle. */
const NATIVE_PASS = "native";

/** Runs this package's `tsup` again for one pass, and fails the build when that pass fails. */
function runPass(format) {
  const result = spawnSync("tsup", [], {
    stdio: "inherit",
    env: { ...process.env, [CHAINED_FORMAT]: format },
  });

  if (result.error) {
    throw new Error(`${format} build failed to start: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${format} build exited with ${result.status}`);
  }
}

/**
 * Build config shared by every component package.
 *
 * The formats are built as two sequential tsup runs rather than one run listing
 * both. tsup builds the formats of a single config concurrently, and each
 * format's esbuild pass writes the compiled stylesheet to the same
 * `dist/index.css`. Two writers racing on one path leave the file torn: the
 * shorter output lands over the longer one and the tail of the longer survives,
 * which shows up as a stray `;` and an unmatched `}`. Strict parsers
 * (Turbopack, lightningcss) reject that outright while the JS output is fine.
 *
 * It reproduced on roughly a third of clean `atoms.icon` builds, and shipped in
 * `@behivetech/atoms.icon@0.2.1`.
 *
 * Chaining through `onSuccess` keeps this in one place: every package's `build`
 * script stays a plain `tsup`. Watch mode keeps the original single-run
 * behavior — it rebuilds constantly and never publishes, and chaining a second
 * process on every keystroke would cost more than the race does there.
 *
 * `client` marks a package whose components cannot render in a server
 * component (state, effects, context, event handlers) as a client module, so a
 * Next app imports it directly instead of through a re-export file of its own.
 * `true` leads every output with `"use client"` through a banner, with treeshake
 * off because rollup's pass drops a module-level directive. A list of entry
 * names marks only those entries, for a package with a server-safe second entry.
 * The last pass checks the finished `dist/` (see `checkClientDirective`), so a
 * bundler change that moves the directive fails the build. Leave it out for a
 * package that server components import directly: a client module would break
 * them.
 *
 * `native` marks a package with `.native.tsx` renderers (a block component). After the
 * esm pass a third one builds `dist/index.native.js` from the same `index.ts`, with
 * `.native.tsx` and `.native.ts` ahead of `.tsx` and `.ts`, React Native and React
 * external and no stylesheet (the web passes own `dist/index.css`), and the declarations of the native
 * entry in `dist/native/` (`emitNativeDeclarations`). The web passes
 * never resolve a `.native` file, so `react-native` is imported by `index.native.js`
 * only. The package's `exports["."]` names it under the `react-native` condition,
 * before `import` and `require`, with `types` pointing at `dist/native/index.d.ts` inside it (TypeScript reads
 * the first matching condition, so a consumer with `customConditions: ["react-native"]`, as Expo's
 * `tsconfig.base` sets, gets the native props, and every other consumer skips it). Watch mode builds the web bundles only.
 * A list in place of `true` names the entries the native pass builds, for a package with an entry that has no
 * place on a phone (`native: ["index", "rich-text"]` leaves a server-side `sanitize` entry out).
 */
export function createComponentConfig(overrides = {}) {
  const {
    esbuildPlugins = [],
    plugins = [],
    client = false,
    native = false,
    ...rest
  } = overrides;
  const chainedFormat = process.env[CHAINED_FORMAT];
  const isWatch =
    process.argv.includes("--watch") || process.argv.includes("-w");

  // What `client` forces on the build. Applied after `rest` so an override cannot
  // strip the directive; a banner of the package's own would be replaced by it,
  // so that combination fails here with the cause named.
  const clientOptions = {
    ...(client === true
      ? { banner: { js: CLIENT_DIRECTIVE }, treeshake: false }
      : {}),
    ...(Array.isArray(client) ? { treeshake: false } : {}),
  };

  if (client && rest.banner?.js) {
    throw new Error(
      'createComponentConfig: `client` sets the JS banner to the "use client" directive; pass a banner only for a package that is not `client`.',
    );
  }

  const { onSuccess: ownOnSuccess, ...passRest } = rest;

  const base = {
    ...clientOptions,
    ...(Array.isArray(client)
      ? { plugins: [clientEntryPlugin(client), ...plugins] }
      : { plugins }),
    entry: ["index.ts"],
    sourcemap: false,
    // Off, so a plain `.css` import (the `<name>.block.css` a block's builder writes) is emitted to
    // `dist/index.css`, the package's `./styles.css`. With it on, tsup folds the stylesheet into the
    // JavaScript and `./styles.css` does not exist.
    injectStyle: false,
    external: ["react", "react-dom"],
    // tsup leaves every package's dependencies and peer dependencies external: an app loads one copy of
    // each for all the components it uses, not one inside each.
    esbuildPlugins,
  };

  // One run, both formats, one declaration pass — see the note above on why watch
  // mode keeps the original behavior.
  if (isWatch) {
    return {
      ...base,
      format: ["cjs", "esm"],
      dts: true,
      clean: true,
      ...rest,
      ...clientOptions,
    };
  }

  // The native pass (`native: true`, run last by the esm pass below).
  if (chainedFormat === NATIVE_PASS) {
    return nativePassConfig(
      passRest,
      { entry: base.entry, external: base.external, plugins, esbuildPlugins },
      native,
    );
  }

  // The second pass. `clean` stays off or it would delete the first pass's output.
  //
  // This pass owns the declarations. Every package is `"type": "module"`, so the
  // esm pass emits `index.d.ts` — the file each package's `exports["."].types`
  // actually points at — while the cjs pass would emit `index.d.cts`, which no
  // package references. Generating declarations in both passes meant paying for
  // the slowest part of the build twice per package, sequentially, across ~30
  // component packages. That is what once pushed another app's deploy past its
  // 45 minute build limit once the passes were serialized.
  //
  // It checks the finished dist/ for the directive, then starts the native pass when `native` is set.
  if (chainedFormat) {
    const config = {
      ...base,
      format: [chainedFormat],
      dts: true,
      clean: false,
      ...passRest,
      ...clientOptions,
    };

    return {
      ...config,
      onSuccess: async () => {
        checkClientDirective({
          dir: process.cwd(),
          client,
          entries: entryNames(config.entry),
        });

        // The native bundle is built from the same sources once the web bundles are checked.
        if (native) {
          runPass(NATIVE_PASS);
        }

        // The package's own hook still runs: the check does not replace it.
        if (typeof ownOnSuccess === "function") {
          await ownOnSuccess();
        }
      },
    };
  }

  return {
    ...base,
    format: ["cjs"],
    dts: false,
    clean: true,
    // The package's own `onSuccess` is not here: it runs in the last pass, so it
    // runs once and after the build is complete, and it cannot replace this step.
    ...passRest,
    ...clientOptions,
    onSuccess: async () => {
      runPass("esm");
    },
  };
}
