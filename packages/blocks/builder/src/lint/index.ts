// The entry of `@behivetech/blocks.builder/lint`: `block lint` as a function, for a script, an editor or a test of
// your own. A subpath of its own, because it loads the TypeScript compiler, which the main entry does not.
export {
  checkBlockFolder,
  isAppManifest,
  isNativeOnlyManifest,
  isRouteFolder,
  type FolderContext,
  type OutsideSource,
} from "./conventions.js";
export {
  foldersUnder,
  formatProblem,
  lintFolders,
  type LintOptions,
  type LintProblem,
  type LintReport,
} from "./folders.js";
export type { CrossPackageCss, PackageManifest } from "./packaging.js";
export type { ReachingEntry } from "./selector-keys.js";
export {
  NO_SETTINGS,
  readLintSettings,
  type LintSettings,
} from "./settings.js";
