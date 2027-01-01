import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { CrossPackageCss } from "./packaging.ts";
import type { ReachingEntry } from "./selector-keys.ts";

/**
 * What a project tells `block lint` about itself, in the `"blocks": { "lint": { ... } }` member of its workspace
 * root's `package.json` (the package's own `package.json` when it is not in a workspace). Both lists are empty
 * by default: every exception is a decision someone makes and writes down.
 */
export interface LintSettings {
  /**
   * The stylesheets of another package a component may import, by package name, then by the component file that
   * imports it: `{ "@acme/modal": { "modal.tsx": ["@acme/card/card.block.css"] } }`. A package that re-emits
   * another's stylesheet, so its own `styles.css` works alone, is the usual reason.
   */
  readonly crossPackageCss: CrossPackageCss;
  /**
   * The hand-written `.css` files allowed beside a block, by path from the workspace root, each with its reason:
   * `{ "src/legacy/legacy.css": "moves into the block in #12" }`.
   */
  readonly handWrittenCss: Readonly<Record<string, string>>;
  /**
   * Where the project's apps are, as folders from the workspace root where `*` stands for one folder name:
   * `["apps/*", "apps/platform/*"]`. When given, it decides both questions the rules ask about a package: it is an
   * app (it may import a component stylesheet of another package) when its folder matches, and its `app` and `pages`
   * folders are route folders only then, whatever its dependencies say. A library under `packages-local` that
   * depends on `next` is not an app. When left out, the package's own `package.json` decides: an app depends on
   * `next`, `expo` or `expo-router`, and a route folder needs `next` or `expo-router`.
   */
  readonly appFolders?: readonly string[];
  /**
   * The block files whose `web` may keep selector keys (a key that starts with `&`), by path from the workspace root,
   * each with its reason and the number of such keys it has today:
   * `{ "src/markdown/markdown.block.ts": { "reason": "styles HTML an engine writes", "keys": 12 } }` (contract 984). Only a
   * file whose HTML an engine writes qualifies for good; while a project migrates, a file may be listed with the issue
   * that migrates it. A listed file that gains a key fails the lint; one that has fewer, or none, or is gone, is a
   * stale entry that fails until it is lowered or removed, so the list only shrinks.
   */
  readonly reachingSelectors?: Readonly<Record<string, ReachingEntry>>;
}

/** The settings of a project that gives none. */
export const NO_SETTINGS: LintSettings = {
  crossPackageCss: {},
  handWrittenCss: {},
  reachingSelectors: {},
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** The segments of an `appFolders` entry, without a trailing slash. */
const segmentsOf = (pattern: string): string[] =>
  pattern.replace(/\/+$/, "").split("/");

/**
 * Whether `inner` reaches into a folder `outer` matches: each segment of `outer` is the same as `inner`'s, or
 * `inner` has a wildcard there (an `apps` entry with one wildcard segment, and one with two). The nested folder
 * would become the app, and its route folders would be lost. A literal in `inner` under a wildcard in `outer`
 * (`apps/platform/*` under `apps/*`) is a deliberate exception and is not refused.
 */
const nestsIn = (inner: string[], outer: string[]): boolean =>
  outer.length < inner.length &&
  outer.every(
    (segment, index) => segment === inner[index] || inner[index] === "*",
  );

const appFoldersOf = (
  value: unknown,
  where: string,
): readonly string[] | undefined => {
  const refused = `${where}: "blocks"."lint"."appFolders" must be a list of folders from the workspace root, such as ["apps/*", "apps/platform/*"]`;

  if (
    value !== undefined &&
    (!isStrings(value) ||
      value.some(
        (item) =>
          item === "" ||
          item.startsWith("/") ||
          /(^|\/)\.\.?(\/|$)/.test(item) ||
          segmentsOf(item).includes(""),
      ))
  ) {
    throw new Error(refused);
  }
  const patterns = ((value ?? []) as string[]).map(segmentsOf);

  if (
    patterns.some((inner) => patterns.some((outer) => nestsIn(inner, outer)))
  ) {
    throw new Error(
      `${refused}; no entry may lie inside another's match, where a wildcard in the deeper entry stands for any segment of the other (["apps/*", "apps/*/*"] would make a nested folder the app and lose its route folders)`,
    );
  }

  return value === undefined
    ? undefined
    : (value as string[]).map((item) => item.replace(/\/+$/, ""));
};

/**
 * The app a folder is in, by location: the folder itself or its nearest ancestor (from the workspace root, with `/`)
 * that is one of the `appFolders`, whose each `*` is one folder name; `undefined` when it is in none. A `package.json`
 * inside the folder changes nothing: the project said where its apps are.
 */
export const appRootOf = (
  folder: string,
  appFolders: readonly string[],
): string | undefined => {
  const parts = folder.split("/");
  let found: string | undefined;

  for (let length = parts.length; length > 0 && !found; length -= 1) {
    const candidate = parts.slice(0, length).join("/");

    found = isInAppFolder(candidate, appFolders) ? candidate : undefined;
  }

  return found;
};

/** Whether a package folder (from the workspace root, with `/`) is one of the `appFolders`: each `*` is one folder name. */
export const isInAppFolder = (
  packageFolder: string,
  appFolders: readonly string[],
): boolean => {
  const parts = packageFolder.split("/");

  return appFolders.some((pattern) => {
    const wanted = pattern.split("/");

    return (
      wanted.length === parts.length &&
      wanted.every((part, index) => part === "*" || part === parts[index])
    );
  });
};

const crossPackageCssOf = (value: unknown, where: string): CrossPackageCss => {
  if (
    value !== undefined &&
    (!isRecord(value) ||
      !Object.values(value).every(
        (files) =>
          isRecord(files) &&
          Object.values(files).every((list) => isStrings(list)),
      ))
  ) {
    throw new Error(
      `${where}: "blocks"."lint"."crossPackageCss" must be an object of package names, each an object of component files, each a list of stylesheets, such as { "@acme/modal": { "modal.tsx": ["@acme/card/card.block.css"] } }`,
    );
  }

  return (value ?? {}) as CrossPackageCss;
};

const handWrittenCssOf = (
  value: unknown,
  where: string,
): Readonly<Record<string, string>> => {
  if (
    value !== undefined &&
    (!isRecord(value) ||
      !Object.values(value).every((reason) => typeof reason === "string"))
  ) {
    throw new Error(
      `${where}: "blocks"."lint"."handWrittenCss" must be an object of paths, each with the reason it is allowed, such as { "src/legacy.css": "moves into the block in #12" }`,
    );
  }

  return (value ?? {}) as Record<string, string>;
};

const reachingSelectorsOf = (
  value: unknown,
  where: string,
): Readonly<Record<string, ReachingEntry>> => {
  if (
    value !== undefined &&
    (!isRecord(value) ||
      !Object.entries(value).every(
        ([path, entry]) =>
          /\.block\.ts$/.test(path) &&
          !path.startsWith("/") &&
          !/(^|\/)\.\.?(\/|$)/.test(path) &&
          isRecord(entry) &&
          typeof entry.reason === "string" &&
          entry.reason.trim() !== "" &&
          Number.isInteger(entry.keys) &&
          (entry.keys as number) > 0,
      ))
  ) {
    throw new Error(
      `${where}: "blocks"."lint"."reachingSelectors" must be an object of block files from the workspace root, each { "reason": "why it keeps selector keys", "keys": <how many it has, above zero> }, such as { "src/markdown/markdown.block.ts": { "reason": "styles HTML an engine writes", "keys": 12 } }`,
    );
  }

  return (value ?? {}) as Record<string, ReachingEntry>;
};

/**
 * The lint settings in the `package.json` of `root`.
 *
 * @throws Error when the file is not valid JSON or a setting has the wrong shape: a misspelled exception must not
 * quietly turn into "no exceptions", or into permission.
 */
export const readLintSettings = (root: string): LintSettings => {
  const manifest = join(root, "package.json");
  let settings = NO_SETTINGS;

  if (existsSync(manifest)) {
    let parsed: unknown;

    try {
      parsed = JSON.parse(readFileSync(manifest, "utf8"));
    } catch (error) {
      throw new Error(
        `${manifest} is not valid JSON, so the "blocks"."lint" settings cannot be read: ${(error as Error).message}`,
      );
    }
    const blocks = isRecord(parsed) ? parsed.blocks : undefined;
    const lint = isRecord(blocks) ? blocks.lint : undefined;

    if (lint !== undefined) {
      if (!isRecord(lint)) {
        throw new Error(`${manifest}: "blocks"."lint" must be an object`);
      }
      settings = {
        crossPackageCss: crossPackageCssOf(lint.crossPackageCss, manifest),
        handWrittenCss: handWrittenCssOf(lint.handWrittenCss, manifest),
        appFolders: appFoldersOf(lint.appFolders, manifest),
        reachingSelectors: reachingSelectorsOf(
          lint.reachingSelectors,
          manifest,
        ),
      };
    }
  }

  return settings;
};
