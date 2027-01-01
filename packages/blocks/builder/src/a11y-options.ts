import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  declaredPaths,
  NOTHING_DECLARED,
  readDeclared,
  type Declared,
} from "./a11y-declared.js";
import { packageOf } from "./blocks-config.js";
import { DEFAULT_THEME, type Theme } from "./a11y-color.js";
import { readBrandTheme } from "./a11y-brand.js";
import { readTheme } from "./a11y-theme.js";
import { BuildError } from "./build-error.js";
import { isSkippedName } from "./file-filter.js";
import { nativeTokens } from "./native-tokens.js";
import { shipsNative } from "./ships-native.js";

/*
 * What a package tells the accessibility checks that a block cannot say about itself (`"blocks": { "a11y": ... }` in
 * the package's `package.json`, beside `native` and `layer`):
 *
 * - `surface`: the color token, or list of tokens, the package's blocks are placed on. A text color on a node
 *   with no background of its own (or a `transparent` one) is measured against each, in each scheme, so a
 *   block that never sets a background is still held to 4.5:1 on the surfaces it is used on, and a translucent
 *   background is measured over each. A token is written as a role (`"surface"`, `"surface-container-high"`) or
 *   as its custom property (`"md-sys-color-surface"`).
 * - `graphic`: key paths of nodes whose `color` draws a graphic (an icon), held to 3:1 as non-text content
 *   (WCAG 1.4.11) instead of 4.5:1. The path is the one a finding prints (`BHT__Notice.children.icon`).
 * - `notText`: key paths of nodes that draw nothing with their `color`: a tint through `currentColor` (a state
 *   layer), a scrim, or a glyph shown only over a fill a single-variant check cannot see. Their contrast is not
 *   checked, so say why in a comment beside the color in the block.
 * - `webComponent`: key paths of nodes the web renders as another component (a `Button` the node's props go to), which
 *   draws its own focus ring and sizes its own target: the web half of those two checks is not asked of the block.
 * - `elementRole`: key paths of nodes that have states and no `role` in a web-only package because the element
 *   (`a`, `button`) or the library (Radix) gives the role on the web. Without it a node with states and no role is
 *   `a11y/role-missing` there too. A package that ships native declares the role instead.
 * - `nativeAnnounced`: the paths of accessibility keys with no prop on native (`BHT__Checkbox.variants.invalid.a11y.invalid`,
 *   the path `a11y/native-unsupported` prints) that the native renderer announces itself, as text in the accessibility
 *   hint: the key then reaches assistive technology on native, so the build does not list it as unsupported.
 * - `declared`: for a check, the path of a warning or a note and the reason the build cannot settle it (text over a
 *   photo, a state that is visual only by design): it is then listed with its reason and does not fail `--strict`.
 *   See `a11y-declared.ts`.
 *
 * A path names its block (its first segment), which must be defined in the package, and the node, which the
 * block must have: a path that names neither fails the build, so a declaration cannot go stale and hide a finding.
 */

/** The declarations of a package for the accessibility checks, as the checks read them. */
export interface A11yOptions {
  /** Whether the package ships a native module (a web-only package skips the native-only findings). */
  readonly native: boolean;
  /** Custom property names of the color tokens the package's blocks sit on; empty when it declares none. */
  readonly surfaces: readonly string[];
  /** Key paths of nodes whose `color` draws a graphic. */
  readonly graphic: readonly string[];
  /** Key paths of nodes whose `color` draws nothing. */
  readonly notText: readonly string[];
  /** Key paths of nodes the web renders as another component. */
  readonly webComponent: readonly string[];
  /** Key paths of nodes whose role the element or the library gives on the web. */
  readonly elementRole: readonly string[];
  /** Paths of accessibility keys with no native prop that the native renderer announces itself. */
  readonly nativeAnnounced: readonly string[];
  /** The token values the package is measured with: the registry's, with the colors of its `blocks.theme` over them. */
  readonly theme: Theme;
  /** The reasons the package gives for warnings and notes the build cannot settle, by check id and path. */
  readonly declared: Declared;
}

/** The options of a package that declares nothing: native, and no surface. */
export const NO_OPTIONS: A11yOptions = {
  native: true,
  surfaces: [],
  graphic: [],
  notText: [],
  webComponent: [],
  elementRole: [],
  nativeAnnounced: [],
  theme: DEFAULT_THEME,
  declared: NOTHING_DECLARED,
};

const PATH_KEYS = [
  "graphic",
  "notText",
  "webComponent",
  "elementRole",
  "nativeAnnounced",
] as const;
const DECLARED_KEY = "declared";
const KEYS = ["surface", ...PATH_KEYS, DECLARED_KEY];
const COLOR_PREFIX = "md-sys-color-";
const DEFINE_BLOCK = /defineBlock\(\s*["']([^"']+)["']/g;

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** A role or custom property name as the custom property name, when it is a color token in both schemes. */
const surfaceName = (text: string): string | undefined => {
  const name = text.startsWith(COLOR_PREFIX) ? text : `${COLOR_PREFIX}${text}`;
  const known = [nativeTokens.light, nativeTokens.dark].every(
    (table) =>
      Object.hasOwn(table, name) &&
      typeof (table as Readonly<Record<string, unknown>>)[name] === "string",
  );

  return known ? name : undefined;
};

/**
 * The token values a package is measured with: its `blocks.brand` table, or its inline `blocks.theme`, or the
 * registry's own; naming both is an error, because the brand's colors would hide the theme's.
 */
const themeOf = (
  blocks: { theme?: unknown; brand?: unknown },
  where: { file: string; dir: string },
): Theme => {
  if (blocks.brand !== undefined && blocks.theme !== undefined) {
    throw new BuildError(
      where.file,
      'package.json "blocks"',
      '"brand" and "theme" both give the colors the package is measured with: keep the brand table, or the inline theme',
    );
  }

  return blocks.brand === undefined
    ? readTheme(blocks.theme, where.file)
    : readBrandTheme(blocks.brand, where.file, where.dir);
};

/**
 * Folders of a package's root that are build output or a native project, not source. The build's own filter
 * (`isSkippedName`, which this walk shares) cannot skip them by name at any depth: `src/build` may be a component.
 */
const SKIPPED_AT_ROOT = new Set(["build", "ios", "android"]);

/** The `*.block.ts` files under a folder, at any depth, leaving out the skipped folders (`isRoot`: `dir` is the package's folder). */
const blockFilesIn = (dir: string, isRoot = true): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    const isSource = entry.isDirectory()
      ? !isSkippedName(entry.name) &&
        !(isRoot && SKIPPED_AT_ROOT.has(entry.name))
      : false;
    let found: string[] = [];

    if (isSource) {
      found = blockFilesIn(path, false);
    } else if (entry.isFile() && entry.name.endsWith(".block.ts")) {
      found = [path];
    }

    return found;
  });

/**
 * The root class names the block files of a package define (`defineBlock("BHT__Name", ...)`), read from the text.
 * It reads the package's folder and every folder under it except the skipped ones: a package with one component keeps
 * its block file beside it, and one with many (the platform UI kit, an app) keeps each beside its own component.
 */
const walkBlockNames = (dir: string): string[] =>
  blockFilesIn(dir)
    .flatMap((file) => [...readFileSync(file, "utf8").matchAll(DEFINE_BLOCK)])
    .map((match) => match[1] as string);

/** What each package's walk found, so a build of many block files reads the package once, not once per file. */
const walked = new Map<string, string[]>();

/** Forgets what the walks found, so the next lookup reads the folders again: a watch calls it before it rebuilds, when a block may have been added, renamed or deleted. */
export const forgetBlockNames = (): void => {
  walked.clear();
};

/**
 * The block names of a package, from its last walk, or from a new one.
 *
 * @param dir The package's folder.
 * @param fresh Walk again: a block added or renamed since (a watch) is not in the last walk.
 */
const blockNamesIn = (dir: string, fresh: boolean): string[] => {
  let names = fresh ? undefined : walked.get(dir);

  if (names === undefined) {
    names = walkBlockNames(dir);
    walked.set(dir, names);
  }

  return names;
};

/** The first path of `listed` whose block is not in `named`, with the key it is declared under, or `undefined`. */
const firstMissing = (
  listed: ReadonlyArray<readonly [string, string[]]>,
  named: readonly string[],
): { key: string; path: string } | undefined => {
  let found: { key: string; path: string } | undefined;

  for (const [key, list] of listed) {
    const path = list.find(
      (item) => !named.includes(item.split(".")[0] as string),
    );

    if (found === undefined && path !== undefined) {
      found = { key, path };
    }
  }

  return found;
};

/**
 * The accessibility declarations of the package a block file belongs to. Call it once per file: the package's folder
 * is walked for its block names once, and again only when a declaration names a block the last walk did not find.
 *
 * @param file The block file.
 * @throws BuildError when `a11y` is not an object of the keys above, a surface is not a color token, or a path
 * names a block the package does not define.
 */
export const a11yOptionsOf = (file: string): A11yOptions => {
  const { dir, config: blocks } = packageOf(file);
  const raw = blocks.a11y;
  const fail = (reason: string) =>
    new BuildError(file, 'package.json "blocks.a11y"', reason);
  const config = (raw ?? {}) as Record<string, unknown>;

  if (typeof config !== "object" || Array.isArray(config)) {
    throw fail(
      `must be an object of ${KEYS.map((key) => `"${key}"`).join(", ")}`,
    );
  }
  const unknownKeys = Object.keys(config).filter((key) => !KEYS.includes(key));

  if (unknownKeys.length > 0) {
    throw fail(
      `unknown key ${unknownKeys.join(", ")}: only ${KEYS.map((key) => `"${key}"`).join(", ")} are read`,
    );
  }
  const surface = config.surface === undefined ? [] : [config.surface].flat();
  const paths = Object.fromEntries(
    PATH_KEYS.map((key) => [key, config[key] ?? []]),
  );

  if (!isStrings(surface) || !Object.values(paths).every(isStrings)) {
    throw fail(
      `${["surface", ...PATH_KEYS].map((key) => `"${key}"`).join(", ")} are a text or a list of texts`,
    );
  }
  const declared = readDeclared(config[DECLARED_KEY]);

  if (typeof declared === "string") {
    throw fail(declared);
  }
  const surfaces = surface.map((text) => ({ text, name: surfaceName(text) }));
  const bad = surfaces.find(({ name }) => name === undefined);

  if (bad) {
    throw fail(`"surface" names ${bad.text}, which is not a color token`);
  }
  // every path a declaration names, by the key it is written under
  const listed: ReadonlyArray<readonly [string, string[]]> = [
    ...PATH_KEYS.map((key) => [key, paths[key] as string[]] as const),
    [DECLARED_KEY, declaredPaths(declared)],
  ];
  let named: readonly string[] = [];
  let missing: { key: string; path: string } | undefined;

  if (listed.some(([, list]) => list.length > 0)) {
    named = blockNamesIn(dir, false);
    missing = firstMissing(listed, named);
    if (missing !== undefined) {
      // a block added since the last walk is not a stale declaration: look again before failing
      named = blockNamesIn(dir, true);
      missing = firstMissing(listed, named);
    }
  }

  if (missing !== undefined) {
    throw fail(
      `"${missing.key}" names ${missing.path}, but no block of this package is called ${missing.path.split(".")[0]} (its blocks: ${named.join(", ")})`,
    );
  }

  return {
    native: shipsNative(file),
    surfaces: surfaces.map(({ name }) => name as string),
    graphic: paths.graphic as string[],
    notText: paths.notText as string[],
    webComponent: paths.webComponent as string[],
    elementRole: paths.elementRole as string[],
    nativeAnnounced: paths.nativeAnnounced as string[],
    theme: themeOf(blocks, { file, dir }),
    declared,
  };
};
