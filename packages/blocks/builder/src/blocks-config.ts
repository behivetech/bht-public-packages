import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { BuildError } from "./build-error.js";
import { findUp } from "./find-up.js";

/** The `"blocks"` member of a package's `package.json`: what the builder reads about the package. */
export interface BlocksConfig {
  /** `false` for a web-only package: no native module is written. */
  readonly native?: unknown;
  /** `false` to leave the package's CSS unlayered, or a cascade layer name to write it in (see `layerOf`). */
  readonly layer?: unknown;
  /** In the workspace root's `package.json` only: the folders whose blocks are written in a layer (see `layerOf`). */
  readonly layers?: unknown;
  /** The accessibility checks' declarations about the package (`surface`, `graphic`, `notText`, `webComponent`, `elementRole`, `nativeAnnounced`, `declared`): see `a11yOptionsOf`. */
  readonly a11y?: unknown;
  /** The colors the package's app gives the registry's color tokens, light and dark, which the accessibility checks measure the web with: see `readTheme`. */
  readonly theme?: unknown;
  /** The path of the brand table the package's app gives the runtime (`BlockSchemeProvider`'s `brand`), whose colors the accessibility checks measure the web and native with: see `readBrandTheme`. */
  readonly brand?: unknown;
  /**
   * Folders, relative to the package, that the package's Sass is compiled with as load paths (a Next app's
   * `sassOptions.loadPaths`): the converter reads it so `@use "brand"` resolves as it does in the app.
   */
  readonly sassLoadPaths?: unknown;
}

/** What was read from a `package.json`, kept while the file's modification time is the same, so an edit is seen by a running watch. */
const cache = new Map<string, { mtime: number; config: BlocksConfig }>();

/** The `"blocks"` member of `manifest`, read for the block `file` (named in an error). */
export const readConfig = (manifest: string, file: string): BlocksConfig => {
  const mtime = statSync(manifest).mtimeMs;
  const known = cache.get(manifest);
  let config: BlocksConfig;

  if (known?.mtime === mtime) {
    config = known.config;
  } else {
    let blocks: unknown;

    try {
      blocks = (
        JSON.parse(readFileSync(manifest, "utf8")) as { blocks?: unknown }
      ).blocks;
    } catch (error) {
      throw new BuildError(
        file,
        "package.json",
        `${manifest} is not valid JSON, so the package's "blocks" settings cannot be read: ${(error as Error).message}`,
      );
    }
    config = typeof blocks === "object" && blocks !== null ? blocks : {};
    cache.set(manifest, { mtime, config });
  }

  return config;
};

/**
 * The `"blocks"` configuration of the package a block file belongs to: that of the nearest `package.json`
 * above it, `{}` when there is none. The file is read again when it changes.
 *
 * @throws BuildError when the package.json is not valid JSON: a broken file would otherwise silently take the
 * defaults.
 */
export const blocksConfigOf = (file: string): BlocksConfig =>
  packageOf(file).config;

/**
 * The nearest `package.json` above a block file: its folder and its `"blocks"` configuration (`{}` and the
 * file's own folder when there is none).
 */
export const packageOf = (
  file: string,
): { dir: string; config: BlocksConfig } => {
  const start = dirname(file);
  const found = findUp(start, (dir) => existsSync(join(dir, "package.json")));

  return {
    dir: found ?? start,
    config: found ? readConfig(join(found, "package.json"), file) : {},
  };
};

/** Whether `target` is `dir` or inside it, compared by path segments (`..styles` is a folder name, `../x` leaves). */
const isInside = (dir: string, target: string): boolean => {
  const from = relative(dir, target);

  return from !== ".." && !from.startsWith(`..${sep}`) && !isAbsolute(from);
};

/** Whether the entry stays in the package, by its path and, when the folder exists, by where its links lead. */
const staysInPackage = (dir: string, entry: unknown): entry is string => {
  const path = typeof entry === "string" ? resolve(dir, entry) : undefined;
  let inside =
    path !== undefined &&
    entry !== "" &&
    !isAbsolute(entry as string) &&
    !/^[A-Za-z]:/.test(entry as string) &&
    isInside(dir, path);

  if (inside && path !== undefined && existsSync(path)) {
    inside = isInside(realpathSync(dir), realpathSync(path));
  }

  return inside;
};

/**
 * The folders the app that owns the stylesheet compiles its Sass with, which `next.config` does not let the
 * converter read: its `node_modules` (where Next resolves `@behivetech/tokens/breakpoints.scss` from) and the
 * `"blocks": { "sassLoadPaths": [...] }` of its `package.json`, relative to the package (`["src/styles"]`).
 *
 * @param stylesheet The stylesheet being compiled.
 * @throws Error when `sassLoadPaths` is not a list of folder names inside the package (a link out of it
 * included): a misspelled setting must not quietly leave a `@use` unresolved, or reach another app's files.
 */
export const appLoadPaths = (stylesheet: string): string[] => {
  const { dir, config } = packageOf(stylesheet);
  const listed = config.sassLoadPaths ?? [];

  if (
    !Array.isArray(listed) ||
    !listed.every((entry) => staysInPackage(dir, entry))
  ) {
    throw new Error(
      `${join(dir, "package.json")}: "blocks"."sassLoadPaths" must be a list of folder names inside the package, such as ["src/styles"]`,
    );
  }

  return [
    join(dir, "node_modules"),
    ...(listed as string[]).map((entry) => resolve(dir, entry)),
  ];
};
