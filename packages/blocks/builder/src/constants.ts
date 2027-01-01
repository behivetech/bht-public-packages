/**
 * The builder's constants, kept in one place so no copy can drift: the fixed lists more than one part of the block
 * tooling reads, and the accessibility thresholds of contract 7.4 as one table, so the rules a block must meet are read
 * in one place rather than spread over the checks. `block lint` imports this file too, and so does the repo's
 * `pnpm check:blocks` through it (`src/lint/folders.ts`), so it holds plain data and types only, which Node loads
 * without a build: no import, no enum. A value one file uses on its own (a pattern, a message) stays in that file.
 */

/* Folders */

/**
 * Folders that hold build output or dependencies, whose files are never sources. `block convert` leaves out these and
 * no more when it looks for what still names a stylesheet, since a test that imports one must keep it.
 */
export const OUTPUT_FOLDERS = ["node_modules", "dist", "coverage"] as const;

/** Folders that hold tests and their fixtures: sources, but never blocks to build or check. */
export const TEST_FOLDERS = [
  "__fixtures__",
  "fixtures",
  "__mocks__",
  "__tests__",
] as const;

/**
 * Folders left out of every search for block files, of every watch and of `pnpm check:blocks`, besides any whose name
 * starts with a dot.
 */
export const SKIPPED_FOLDERS = [...OUTPUT_FOLDERS, ...TEST_FOLDERS] as const;

/**
 * The extensions of the source files that can import a package: `block convert` reads them to see whether
 * `@behivetech/get-class-name` is still used, and its search for what names a stylesheet reads them too. One list,
 * so the walk and the filter cannot drift.
 */
export const CODE_EXTENSIONS = [
  "ts",
  "tsx",
  "mts",
  "cts",
  "js",
  "jsx",
  "mjs",
  "cjs",
  "mdx",
  "vue",
  "svelte",
  "astro",
] as const;

/** The other files `block convert` reads when it looks for what still names a stylesheet. */
export const SEARCHED_EXTENSIONS = ["scss", "css", "json"] as const;

/* Packages */

/** The npm names `block convert` writes: the packages it adds to or removes from a component's `package.json`. */
export const CONVERT_PACKAGE_NAMES = {
  blocksCore: "@behivetech/blocks.core",
  blocksBuilder: "@behivetech/blocks.builder",
  getClassName: "@behivetech/get-class-name",
} as const;

/* Styles */

/** The color schemes a block is built and checked for (contract 7.4). */
export const COLOR_SCHEMES = ["light", "dark"] as const;

/** One color scheme. */
export type ColorScheme = (typeof COLOR_SCHEMES)[number];

/**
 * Style properties whose number is written without a unit: a count or a ratio, not a length. The builder writes
 * `opacity: 0.5`, not `0.5px`, and `block convert` keeps such a value a number.
 */
export const UNITLESS_PROPERTIES = [
  "opacity",
  "zIndex",
  "flex",
  "flexGrow",
  "flexShrink",
  "aspectRatio",
  // counts of lines: `orphans: 3` is `orphans: 3`, not `3px`
  "orphans",
  "widows",
  // a count of lines, not a length: `WebkitLineClamp: 3` is `-webkit-line-clamp: 3`
  "WebkitLineClamp",
  "-webkit-line-clamp",
] as const;

/** The border and outline styles a block may use: the ones both the web and React Native draw. */
export const BORDER_STYLES = ["solid", "dotted", "dashed"] as const;

/** The four sides of a box, in CSS order. */
export const BOX_SIDES = ["top", "right", "bottom", "left"] as const;

/* Accessibility (contract 7.4) */

/** The numbers the accessibility checks hold a block to. */
export const A11Y_THRESHOLDS = {
  /** WCAG 2.2 AA (1.4.3): text against its background, as a ratio. */
  textContrast: 4.5,
  /** WCAG 2.2 AA (1.4.3): large text against its background. */
  largeTextContrast: 3,
  /** WCAG 2.2 AA (1.4.11): a graphic (an icon, a control's edge) against its background. */
  graphicContrast: 3,
  /** WCAG 2.2 AA (1.4.11): a focus indicator against what it sits on. */
  focusContrast: 3,
  /** Text this size or larger, in px, is large text. */
  largeTextPx: 24,
  /** Bold text this size or larger, in px, is large text. */
  largeBoldTextPx: 18.66,
  /** The font weight from which text counts as bold. */
  boldWeight: 700,
  /** The narrowest focus outline on the web, in px. */
  focusOutlinePx: 2,
  /** The smallest target a person can hit on a phone, in dp. */
  nativeTargetDp: 44,
  /** The smallest target a person can hit on the web, in px (WCAG 2.5.8). */
  webTargetPx: 24,
} as const;

/* The native build (the `./native-preset` subpath and the `exports` check of `block check`) */

/** The `package.json` `exports` condition Metro and an Expo app's TypeScript read for a native entry. */
export const NATIVE_EXPORT_CONDITION = "react-native";

/**
 * The order in which the native bundle resolves a file name with no extension: a `.native.tsx` (or `.native.ts`)
 * file shadows the `.tsx` (or `.ts`) of the same name, as Metro resolves them. A block module is not resolved
 * this way: a native renderer imports the `<name>.block.native.ts` the builder wrote by its full name.
 */
export const NATIVE_RESOLVE_EXTENSIONS = [
  ".native.tsx",
  ".native.ts",
  ".tsx",
  ".ts",
  ".jsx",
  ".js",
  ".json",
] as const;

/** The extensions of a native source file, the ones that shadow a web file of the same stem. */
export const NATIVE_SOURCE_EXTENSIONS = [".native.tsx", ".native.ts"] as const;

/** Where the native declarations go, as path segments under the package folder: `dist/native/index.d.ts` is the entry. */
export const NATIVE_TYPES_FOLDER = ["dist", "native"] as const;

/** What `exports["."]["react-native"].types` names: the native entry's declarations. */
export const NATIVE_TYPES_FILE = "./dist/native/index.d.ts";

/** What `exports["."]["react-native"].default` names: the native bundle. */
export const NATIVE_BUNDLE_FILE = "./dist/index.native.js";

/** The name of the esbuild plugin that picks a `.native` file for a relative `.js` specifier. */
export const NATIVE_SPECIFIER_PLUGIN = "bht-native-js-specifier";

/* Components */

/**
 * The endings of the files `block new` writes for a component, after its kebab-case name: the block, the web
 * renderer, the web spec, the React Native renderer and its spec.
 */
export const COMPONENT_FILE_ENDINGS = {
  block: ".block.ts",
  web: ".tsx",
  webSpec: ".spec.tsx",
  native: ".native.tsx",
  nativeSpec: ".native.spec.tsx",
} as const;

/** A component's name for `block new`: kebab-case, so it is also a safe file name that cannot leave its folder. */
export const COMPONENT_NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/**
 * Words a component's name may not produce as its camelCase block name or its PascalCase component name: the JavaScript
 * and TypeScript reserved words, which make `export const delete` and the like fail to compile, and the identifiers the
 * templates declare or import themselves (`useBlock`, `View`, `styles`, ...), which the name would collide with.
 */
export const RESERVED_COMPONENT_WORDS = new Set([
  // reserved words
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "debugger",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "function",
  "if",
  "import",
  "in",
  "instanceof",
  "new",
  "null",
  "return",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",
  "let",
  "static",
  "implements",
  "interface",
  "package",
  "private",
  "protected",
  "public",
  "await",
  "async",
  "arguments",
  "eval",
  "undefined",
  "NaN",
  "Infinity",
  // what the templates declare or import
  "defineBlock",
  "tokens",
  "useBlock",
  "StylesFor",
  "HTMLAttributes",
  "ReactNode",
  "React",
  "View",
  "ViewProps",
  "ViewStyle",
  "StyleProp",
  "StyleSheet",
  "Text",
  "render",
  "screen",
  "describe",
  "it",
  "expect",
  "className",
  "style",
  "styles",
  "children",
  "rest",
  "rootProps",
]);

/** The prefix of a root class (`BHT` in `BHT__StatusChip`): letters, digits and underscores (a `MY_SCOPE` the generators derive), starting with a letter. */
export const ROOT_CLASS_PREFIX_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;
