/**
 * Generates `tokens.scss` (and the same sheet as plain CSS, `tokens.css`) from a source color.
 *
 * Run with `pnpm --filter @behivetech/tokens tokens`. The output is
 * committed: this is a build-time tool, not a runtime dependency.
 *
 * `options.md` beside this file is the complete list of options (the README has
 * a shorter table of the same ones), with why the scheme variant follows the
 * source color's tone, the neon tone map, the `BRAND_NEUTRAL` ladder and
 * the-behive's command line. An unset option changes nothing.
 *
 * It also writes the token modules a block imports (`tokens.ts` into `packages/blocks/core`,
 * `web-tokens.ts` and `native-tokens.ts` into `packages/blocks/builder`, `breakpoints.ts` here) and `breakpoints.scss`, from the same source. They are
 * written only for the package's own sheet: an app's `BRAND_OUT` sheet is not the package's tokens, so it
 * writes none, unless `BRAND_TOKENS_DIR` names a folder laid out like `packages/` (the tests do).
 *
 * Layout: `config.mjs` reads the environment, `scheme.mjs` builds the MD3
 * schemes, `tokenTables.mjs` and `compatSheet.mjs` hold the static parts, and
 * `sheets.mjs` assembles the two sheet shapes this entry point writes, and `nativeBrand.mjs` the brand's native
 * color table (`BRAND_NATIVE_OUT`).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { OPTIONS, SCHEME_NAME, SOURCE, colorsOnly } from "./config.mjs";
import prettier from "prettier";
import {
  assertNativeOutWritable,
  nativeBrandJson,
  nativeBrandModule,
} from "./nativeBrand.mjs";
import { build, buildColorsOnly, toPlainCss } from "./sheets.mjs";
import {
  breakpointsModule,
  breakpointsSheet,
  nativeTokensModule,
  tokensModule,
  webTokensModule,
} from "./tokenModules.mjs";

// `BRAND_OUT` lets an app point the generator at its own stylesheet, which is
// how camp gets `BRAND_SOURCE=#54B956 BRAND_OUT=apps/camp/src/app/brand.scss`
// without this package knowing anything about that app. A relative path is
// resolved against the directory the command was started in (`INIT_CWD`, which
// pnpm sets), not the package folder pnpm runs the script from, so the paths
// in the examples work from the repo root.
const out = process.env.BRAND_OUT
  ? resolve(process.env.INIT_CWD || process.cwd(), process.env.BRAND_OUT)
  : join(dirname(fileURLToPath(import.meta.url)), "..", "tokens.scss");

// `BRAND_NATIVE_OUT` writes the brand's native colors (a `.json` table or a `.ts` module); with no `BRAND_OUT`
// beside it the run writes that file only, never the shared `tokens.scss`.
const nativeOut = OPTIONS.nativeOut
  ? resolve(process.env.INIT_CWD || process.cwd(), OPTIONS.nativeOut)
  : null;

if (nativeOut === null || process.env.BRAND_OUT) {
  const sheet = colorsOnly ? buildColorsOnly() : build();
  // A `.css` target gets the same sheet as plain CSS (the platform's brand sheets); anything else is Sass.
  writeFileSync(out, out.endsWith(".css") ? toPlainCss(sheet) : sheet, "utf8");
  console.log(
    `wrote ${out}  (source ${SOURCE}, scheme ${SCHEME_NAME}${colorsOnly ? ", colors only" : ""})`,
  );
}

if (nativeOut !== null) {
  const text = nativeOut.endsWith(".json")
    ? nativeBrandJson()
    : nativeBrandModule();
  assertNativeOutWritable(nativeOut);
  mkdirSync(dirname(nativeOut), { recursive: true });
  writeFileSync(
    nativeOut,
    await prettier.format(text, {
      ...(await prettier.resolveConfig(nativeOut)),
      filepath: nativeOut,
    }),
    "utf8",
  );
  console.log(`wrote ${nativeOut}  (native colors, source ${SOURCE})`);
}

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The repo's `packages` folder: the token modules are written under it, in the packages that use them. */
const packagesRoot = join(packageRoot, "..");

/** Where the token modules go: the folder `BRAND_TOKENS_DIR` names (laid out like `packages/`), else `packages/` for the package's own sheet, else nowhere. */
const modulesRoot = () => {
  let root = packagesRoot;
  if (process.env.BRAND_TOKENS_DIR) {
    root = resolve(
      process.env.INIT_CWD || process.cwd(),
      process.env.BRAND_TOKENS_DIR,
    );
  } else if (process.env.BRAND_OUT) {
    root = null;
  }
  return root;
};

/**
 * The files the token model writes, as `[path under packages/, render]`. Each lands in the package that
 * uses it (contract 6.1, 11.3 and D24): the references in `@behivetech/blocks.core` (`./tokens`, with
 * the hand-written `token-types.ts` its `tokens.ts` imports), the light values the web builder writes
 * as fallbacks and the resolved values per scheme in `@behivetech/blocks.builder`; the breakpoints stay here.
 */
const MODULES = [
  ["blocks/core/src/tokens.ts", tokensModule],
  ["blocks/builder/src/web-tokens.ts", webTokensModule],
  ["blocks/builder/src/native-tokens.ts", nativeTokensModule],
  // Fixed: the package's own `index.ts` imports it.
  ["tokens/src/breakpoints.ts", breakpointsModule],
  ["tokens/breakpoints.scss", breakpointsSheet],
  // The same sheet as `tokens.scss` in plain CSS, for an app whose global sheet is CSS.
  ["tokens/tokens.css", () => toPlainCss(build())],
];

const root = modulesRoot();
if (root && !colorsOnly) {
  await Promise.all(
    MODULES.map(async ([file, render]) => {
      // The config is the repo's own, whichever folder is written, so a test run formats the same way.
      const filepath = join(packagesRoot, file);
      mkdirSync(dirname(join(root, file)), { recursive: true });
      const text = await prettier.format(render(), {
        ...(await prettier.resolveConfig(filepath)),
        filepath,
      });
      writeFileSync(join(root, file), text, "utf8");
    }),
  );
  console.log(`wrote the token modules under ${root}`);
}
