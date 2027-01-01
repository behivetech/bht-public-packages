import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import {
  basename,
  extname,
  isAbsolute,
  relative,
  resolve,
  sep,
} from "node:path";
import { DEFAULT_THEME, type Theme, type TokenTable } from "./a11y-color.js";
import { isColorToken, readColors, type ColorSource } from "./a11y-theme.js";
import { BuildError } from "./build-error.js";
import { COLOR_SCHEMES } from "./constants.js";
import { workspaceRootOf } from "./workspace-root.js";

/*
 * `"blocks": { "brand": "brand.native.json" }` in a package's `package.json`: the brand table the package's app hands
 * to `BlockSchemeProvider` (the file the tokens generator writes with `BRAND_NATIVE_OUT=<name>.json`), so the
 * accessibility checks measure each pair with the colors the app renders on the web and on native. The file is
 * data: it is read with `JSON.parse` and never run, and the path must be a `.json` file inside the workspace.
 */

const PLACE = 'package.json "blocks.brand"';
/** No brand table is near this big (a few hundred colors): a larger file is not one. */
const MAX_BYTES = 256 * 1024;
const BRAND_ID = /^[a-z][a-z0-9-]*$/;
const ACCENT = /^brand-[a-z][a-z0-9-]*$/;
// the top-level keys of a table; the tokens generator's overwrite guard (`packages/tokens/scripts/nativeBrand.mjs`, `TABLE_KEYS`) holds the same list
const KEYS = ["brand", "colors"];

/** Whether `target` is `dir` or inside it, by path segments. */
const isInside = (dir: string, target: string): boolean => {
  const from = relative(dir, target);

  return from !== ".." && !from.startsWith(`..${sep}`) && !isAbsolute(from);
};

/**
 * The file `declared` names, when it is a `.json` file that stays in the workspace (the package's own folder when it is
 * outside any): its path as written, resolved against the package, and again through its links.
 *
 * @throws BuildError when the setting is not a text, names no `.json` file, leaves the workspace or is too big to be a table.
 */
const brandFile = (declared: unknown, file: string, dir: string): string => {
  const fail = (reason: string) => new BuildError(file, PLACE, reason);
  const root = workspaceRootOf(resolve(dir, "package.json")) ?? dir;
  const path = typeof declared === "string" ? resolve(dir, declared) : "";

  if (typeof declared !== "string" || declared === "") {
    throw fail(
      'must be the path of a brand table, such as "brand.native.json" (relative to the package)',
    );
  }
  if (extname(declared) !== ".json" || !isInside(root, path)) {
    throw fail(
      `${JSON.stringify(declared)} must be a .json file inside the workspace`,
    );
  }
  if (!existsSync(path) || !statSync(path).isFile()) {
    throw fail(
      `${JSON.stringify(declared)} is not a file (generate it with BRAND_NATIVE_OUT=${declared} in the tokens generator)`,
    );
  }
  // the check and the read name the same file: the one the path leads to after its links
  const real = realpathSync(path);

  if (!isInside(realpathSync(root), real) || statSync(real).size > MAX_BYTES) {
    throw fail(
      `${JSON.stringify(declared)} leads outside the workspace or is larger than a brand table can be`,
    );
  }

  return real;
};

/** The table's JSON, parsed; the error names the file. */
const parseTable = (path: string, file: string): Record<string, unknown> => {
  let table: unknown;

  try {
    table = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw new BuildError(file, PLACE, `${basename(path)} is not valid JSON`);
  }
  if (typeof table !== "object" || table === null || Array.isArray(table)) {
    throw new BuildError(
      file,
      PLACE,
      `${basename(path)} must be an object { "brand", "colors": { "light", "dark" } }`,
    );
  }

  return table as Record<string, unknown>;
};

/** The id a finding names the brand by: the table's `brand`, else its file's name up to the first dot (`behive.native.json`: `behive`). */
const nameOf = (table: Record<string, unknown>, path: string, file: string) => {
  const id = table.brand ?? basename(path, ".json").split(".")[0];

  if (typeof id !== "string" || !BRAND_ID.test(id)) {
    throw new BuildError(
      file,
      PLACE,
      '"brand" is not a lower-case id such as "behive"',
    );
  }

  return id;
};

/**
 * The token values a package is measured with when it names a brand table: the registry's, with the brand's colors
 * over them in each scheme, for the web and for native alike (the app gives the table to the runtime).
 *
 * @param declared The `blocks.brand` value: a path to the table, relative to the package.
 * @param file The block file, named in an error.
 * @param dir The package's folder.
 * @returns A theme that names the brand and applies to native.
 * @throws BuildError when the path is not a `.json` file inside the workspace, the file is not a table of `light`
 * and `dark` colors (a registry color token or a `brand-` accent, each a `#rrggbb`), or its `brand` is not an id.
 */
export const readBrandTheme = (
  declared: unknown,
  file: string,
  dir: string,
): Theme => {
  const path = brandFile(declared, file, dir);
  const table = parseTable(path, file);
  const source: ColorSource = {
    file,
    place: PLACE,
    accepts: (name) => isColorToken(name) || ACCENT.test(name),
    hideValues: true,
    acceptsText:
      'a color token of the registry or a brand accent (such as "brand-red-vivid"), written as its custom property name without the dashes',
  };
  const unknown = Object.keys(table).find((key) => !KEYS.includes(key));

  if (unknown !== undefined) {
    throw new BuildError(
      file,
      PLACE,
      `unknown key ${JSON.stringify(unknown.slice(0, 40))}: only "brand" and "colors" are read`,
    );
  }
  const colors = (table.colors ?? {}) as Record<string, unknown>;
  const [light, dark]: TokenTable[] = COLOR_SCHEMES.map((scheme) =>
    readColors(scheme, colors[scheme], source),
  );

  return {
    light: { ...DEFAULT_THEME.light, ...light },
    dark: { ...DEFAULT_THEME.dark, ...dark },
    declared: { light: light as TokenTable, dark: dark as TokenTable },
    brand: nameOf(table, declared as string, file),
    native: true,
  };
};
