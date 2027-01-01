import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { findUp } from "./find-up.js";
import {
  NATIVE_BUNDLE_FILE,
  NATIVE_EXPORT_CONDITION,
  NATIVE_TYPES_FILE,
  SKIPPED_FOLDERS,
} from "./constants.js";

/** The parts of a `package.json` the check reads. */
export interface ExportsManifest {
  readonly name?: unknown;
  readonly private?: unknown;
  readonly exports?: unknown;
}

const FIX = `put "${NATIVE_EXPORT_CONDITION}" first in exports["."], as { "types": "${NATIVE_TYPES_FILE}", "default": "${NATIVE_BUNDLE_FILE}" }, ahead of "types", "import" and "require"`;

/**
 * Why a package's `exports["."]` does not give an Expo app the native build, or `undefined` when it does.
 * TypeScript and Metro take the first condition they match, so a package that ships `.native.tsx` renderers
 * lists `react-native` first, holding `types` (the native declarations) and `default` (the native bundle).
 *
 * @param manifest The parsed `package.json`.
 */
export function nativeExportsProblem(
  manifest: ExportsManifest,
): string | undefined {
  const exported = manifest.exports as Record<string, unknown> | undefined;
  const entry = exported?.["."] as Record<string, unknown> | undefined;
  const branch = entry?.[NATIVE_EXPORT_CONDITION] as
    Record<string, unknown> | null | undefined;
  let problem: string | undefined;

  if (typeof entry !== "object" || entry === null) {
    problem = `exports["."] is not an object of conditions: ${FIX}`;
  } else if (Object.keys(entry)[0] !== NATIVE_EXPORT_CONDITION) {
    problem = `exports["."] does not list "${NATIVE_EXPORT_CONDITION}" first: ${FIX}`;
  } else if (
    typeof branch !== "object" ||
    branch === null ||
    Object.keys(branch).join() !== "types,default" ||
    branch.types !== NATIVE_TYPES_FILE ||
    branch.default !== NATIVE_BUNDLE_FILE
  ) {
    problem = `exports["."]["${NATIVE_EXPORT_CONDITION}"] must be { "types": "${NATIVE_TYPES_FILE}", "default": "${NATIVE_BUNDLE_FILE}" }, the files the native pass writes, and nothing else (a condition inside the branch is taken before them): ${FIX}`;
  }

  return problem;
}

/**
 * Whether the package is one this check applies to: a library, not a private app with no `exports`.
 */
const isLibrary = (manifest: ExportsManifest): boolean =>
  manifest.exports !== undefined || manifest.private !== true;

// a renderer (`button.native.tsx`, or a `.native.ts` that is not a generated `<name>.block.native.ts`)
const NATIVE_RENDERER = /(?<!\.block)\.native\.tsx?$/;

/** Whether a folder of the package, outside the build output and the test folders, holds a native renderer. */
const hasNativeRenderer = (dir: string): boolean =>
  readdirSync(dir, { withFileTypes: true }).some((entry) =>
    entry.isDirectory()
      ? !entry.name.startsWith(".") &&
        !(SKIPPED_FOLDERS as readonly string[]).includes(entry.name) &&
        hasNativeRenderer(join(dir, entry.name))
      : NATIVE_RENDERER.test(entry.name),
  );

/** A `package.json` read and parsed: `undefined` when there is none, `error` when it is not valid JSON. */
const readManifest = (
  path: string,
): { manifest?: ExportsManifest; error?: string } | undefined => {
  let result: { manifest?: ExportsManifest; error?: string } | undefined;

  if (existsSync(path)) {
    try {
      result = {
        manifest: JSON.parse(readFileSync(path, "utf8")) as ExportsManifest,
      };
    } catch (error) {
      result = { error: (error as Error).message };
    }
  }

  return result;
};

/**
 * The folder of the package a folder belongs to: the nearest `package.json` above it that has a `name`. A
 * nameless one (a `{ "private": true }` dropped into a folder, a `{ "type": "module" }` marker) is not the
 * package, so it cannot take the published one out of the check.
 */
const rootPackageDir = (start: string): string =>
  findUp(start, (dir) => {
    const read = readManifest(join(dir, "package.json"));

    // a file that is not valid JSON stops the walk, so it is reported where it is and not skipped
    return (
      read?.error !== undefined || typeof read?.manifest?.name === "string"
    );
  }) ?? start;

/**
 * The problems of the packages the block files belong to, one line each: a package with a native renderer
 * (any `<name>.native.tsx` in it) whose `exports["."]` fails `nativeExportsProblem`.
 *
 * @param files The block files `block check` found.
 */
export function nativeExportsProblems(files: readonly string[]): string[] {
  const dirs = new Set(files.map((file) => rootPackageDir(dirname(file))));

  return [...dirs].flatMap((dir) => {
    const path = join(dir, "package.json");
    const { manifest, error } = readManifest(path) ?? {};
    const problem = error
      ? `is not valid JSON, so the native exports cannot be checked: ${error}`
      : undefined;
    const exportsProblem =
      manifest && isLibrary(manifest) && hasNativeRenderer(dir)
        ? nativeExportsProblem(manifest)
        : undefined;
    const found = problem ?? exportsProblem;

    return found ? [`${path}: ${found}`] : [];
  });
}
