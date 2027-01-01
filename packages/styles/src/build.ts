import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { combineStylesheets, readStylesheets } from "./index.ts";

/**
 * `pnpm build` for `@behivetech/styles`: writes `dist/index.css`, the CSS of
 * every styled registry package in one file.
 *
 * One writer, run after every dependency has built (turbo's `^build`), so the
 * packages' own cjs/esm CSS race never reaches the bundle.
 */
const packageDir = process.cwd();
const sheets = readStylesheets(packageDir);
const css = combineStylesheets(sheets);

rmSync(join(packageDir, "dist"), { recursive: true, force: true });
mkdirSync(join(packageDir, "dist"), { recursive: true });
writeFileSync(join(packageDir, "dist", "index.css"), css);

console.log(
  `dist/index.css: ${sheets.length} package stylesheets, ${css.length} bytes`,
);
