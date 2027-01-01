// Two packaging rules `block lint` reads from a folder's own files, besides the block conventions.
//
// - A native file (`*.native.tsx`, `*.native.ts`) imports no block of a package whose `package.json` says
//   `"blocks": { "native": false }`: that block has no native styles, so the native build fails naming it
//   (issue #579). That holds for the package's own block and for another workspace package's component
//   (`@behivetech/atoms.link`), which the caller resolves through `context.workspacePackage`. A package is web-only
//   when its own `package.json` says so, or, unless it ships a native entry of its own (a `react-native` export or
//   field), when one of its direct `dependencies` does (the icon glyph packages are web-only through `icons.base`).
//   Imports are read with TypeScript (packaging-imports.ts): `import type`, `export type` and `{ type X }`-only
//   lists load nothing and are skipped, `export ... from`, `import x = require("…")`, `import("…")` and `require("…")`
//   count like an import, and comments are never imports.
// - A block package imports no stylesheet (`.css`, `.scss`) of another package (a workspace package of any scope,
//   or a relative path out of its own folder; a third-party stylesheet is not a component's), and `tsup.config.ts` bundles none
//   through `noExternal`, unless the package's `crossPackageCss` setting lists it (`blocks.lint.crossPackageCss`
//   in the workspace root's `package.json`, empty by default). Apps are out of scope: they import `styles.css`.

import { posix } from "node:path";
import { readBlockFile } from "./definition.ts";
import {
  STYLESHEET,
  importsOf,
  noExternalStylesheets,
} from "./packaging-imports.ts";
import { BLOCK_FILE, GENERATED, type FileProblem } from "./syntax.ts";

/** The parts of a `package.json` the packaging rules read. */
export interface PackageManifest {
  readonly name?: unknown;
  readonly blocks?: { readonly native?: unknown } | undefined;
  readonly dependencies?: Readonly<Record<string, unknown>> | undefined;
  readonly exports?: unknown;
  readonly [key: string]: unknown;
}

/**
 * The cross-package stylesheet imports a package may make, by package name: the component file that imports it,
 * and what it imports.
 */
export type CrossPackageCss = Readonly<
  Record<string, Readonly<Record<string, readonly string[]>>>
>;

/** What the packaging rules need to know about where a folder is. */
export interface PackagingContext {
  /** Whether the folder belongs to an app: an app is left out of the stylesheet rule, since it imports `styles.css`. */
  readonly inApp?: boolean;
  /** The parsed `package.json` of a workspace package by name; `undefined` for a name that is not one. */
  readonly workspacePackage?: (name: string) => PackageManifest | undefined;
  /**
   * The `package.json` of the package the folder belongs to, for a folder with none of its own (a nested folder
   * of a package): its `blocks.native` setting reaches the nested folders too.
   */
  readonly manifest?: PackageManifest;
  /** The allowed cross-package stylesheet imports. */
  readonly crossPackageCss?: CrossPackageCss;
}

const NATIVE_FILE = /\.native\.tsx?$/;

const NO_PACKAGE: { found: PackageManifest; unreadable: boolean } = {
  found: {},
  unreadable: false,
};

const packageOf = (
  files: Readonly<Record<string, string>>,
): { found: PackageManifest; unreadable: boolean } => {
  let result = NO_PACKAGE;
  const text = files["package.json"];

  if (text !== undefined) {
    try {
      result = {
        found: JSON.parse(text) as PackageManifest,
        unreadable: false,
      };
    } catch {
      result = { found: {}, unreadable: true };
    }
  }

  return result;
};

const RELATIVE = /^\.{0,2}\//;
// "@scope/name/sub/path" and "name/sub/path" name the package "@scope/name" and "name"
const PACKAGE_NAME = /^(@[^/]+\/[^/]+|[^@./][^/]*)/;

/** Whether a package ships a native entry of its own: a `react-native` export condition or field. */
const shipsNative = (found: PackageManifest): boolean =>
  "react-native" in found ||
  JSON.stringify(found.exports ?? {}).includes('"react-native"');

/**
 * Why a workspace package has no native renderer: its own `package.json` says so (`via` is empty), or, unless it
 * ships a native entry of its own, one of its direct dependencies does (`via` names it); `undefined` otherwise.
 */
const webOnlyReason = (
  name: string,
  workspacePackage: PackagingContext["workspacePackage"],
): { via: string } | undefined => {
  const found = workspacePackage?.(name);
  let reason: { via: string } | undefined;

  if (found?.blocks?.native === false) {
    reason = { via: "" };
  } else if (found && !shipsNative(found)) {
    const via = Object.keys(found.dependencies ?? {}).find(
      (dependency) => workspacePackage?.(dependency)?.blocks?.native === false,
    );

    reason = via ? { via } : undefined;
  }

  return reason;
};

/**
 * Whether a stylesheet specifier names another package: a workspace package of any scope other than the
 * package's own, or a relative path that leaves the file's folder. A third-party package is not one.
 */
const isOtherPackageStylesheet = (
  specifier: string,
  own: unknown,
  name: string,
  workspacePackage: PackagingContext["workspacePackage"],
): boolean => {
  const other = PACKAGE_NAME.exec(specifier)?.[1];

  // without a resolver the rule would silently pass every package's stylesheet: the caller must give one
  if (
    STYLESHEET.test(specifier) &&
    !RELATIVE.test(specifier) &&
    other !== undefined &&
    other !== own &&
    typeof workspacePackage !== "function"
  ) {
    throw new TypeError(
      `checkPackaging reads "${specifier}" and needs context.workspacePackage to tell a workspace package from a third-party one`,
    );
  }

  return (
    STYLESHEET.test(specifier) &&
    (RELATIVE.test(specifier)
      ? posix
          .normalize(posix.join(posix.dirname(name), specifier))
          .startsWith("..")
      : other !== undefined &&
        other !== own &&
        workspacePackage?.(other) !== undefined)
  );
};

/**
 * The problems of a folder: a native file importing a web-only block or package, and a cross-package
 * stylesheet.
 *
 * @param files The folder's own files, name to text.
 * @param context Where the folder is and how to read another package; `workspacePackage` is required once a file
 *   imports another package's stylesheet.
 */
export const checkPackaging = (
  files: Readonly<Record<string, string>>,
  context: PackagingContext = {},
): FileProblem[] => {
  const problems: FileProblem[] = [];
  const { found: pkg, unreadable } = packageOf(files);

  if (unreadable) {
    return [
      {
        file: "package.json",
        line: 1,
        rule: "unreadable-package-json",
        message:
          "package.json is not valid JSON, so the packaging rules cannot be read; fix it",
      },
    ];
  }

  const inApp = context.inApp === true;
  // the folder's own manifest speaks for the package only when it has a name: a nameless marker does not
  const named = typeof pkg.name === "string";
  const settings = named ? pkg : (context.manifest ?? pkg);
  const ownName = settings.name;
  const webOnly = settings.blocks?.native === false;
  const allowed: Readonly<Record<string, readonly string[]>> =
    // only in the package's root folder, the one that holds its named `package.json`: a nested folder has no
    // exception, so a file there with the same base name as a listed one is flagged
    (named ? context.crossPackageCss?.[pkg.name as string] : undefined) ?? {};

  for (const [name, text] of Object.entries(files)) {
    if (
      !/\.tsx?$/.test(name) ||
      GENERATED.test(name) ||
      /\.(?:spec|test|example)\./.test(name)
    )
      continue;
    for (const { specifier, line } of importsOf(name, text)) {
      const own = /^\.\/([^/]+\.block)(?:\.(?:web|native))?(?:\.[jt]s)?$/.exec(
        specifier,
      );

      if (webOnly && NATIVE_FILE.test(name) && own) {
        const blockFile = `${own[1]}.ts`;
        const blockText = files[blockFile];
        const roots =
          blockText !== undefined
            ? readBlockFile(blockFile, blockText).blocks.map(
                (block) => block.root,
              )
            : [];

        problems.push({
          file: name,
          line,
          rule: "web-only-block-in-native",
          message: `${roots.join(", ") || own[1]} is a web-only block (package.json has "blocks": { "native": false }) and has no native styles, but this native file imports it; write the native renderer's styles, or drop the native file`,
        });
      }
      const other = PACKAGE_NAME.exec(specifier)?.[1];
      const reason =
        NATIVE_FILE.test(name) && other && !RELATIVE.test(specifier)
          ? webOnlyReason(other, context.workspacePackage)
          : undefined;

      if (reason) {
        problems.push({
          file: name,
          line,
          rule: "web-only-block-in-native",
          message: `${other} is a web-only package (${
            reason.via
              ? `its dependency ${reason.via} has "blocks": { "native": false }`
              : 'its package.json has "blocks": { "native": false }'
          }) and has no native styles, but this native file imports "${specifier}"; give it a native renderer first, or drop this native file`,
        });
      }
      if (
        !inApp &&
        !BLOCK_FILE.test(name) &&
        isOtherPackageStylesheet(
          specifier,
          ownName,
          name,
          context.workspacePackage,
        ) &&
        !(allowed[name] ?? []).includes(specifier)
      ) {
        problems.push({
          file: name,
          line,
          rule: "cross-package-css",
          message: `imports the stylesheet "${specifier}" of another package; a component styles only itself, and a package re-emitting another's stylesheet is a packaging exception listed in the \`crossPackageCss\` setting of \`blocks.lint\` (the workspace root's package.json): a new one is the owner's decision`,
        });
      }
    }
    if (name === "tsup.config.ts" && !inApp) {
      for (const { specifier, line } of noExternalStylesheets(text)) {
        const ok =
          PACKAGE_NAME.exec(specifier)?.[1] === ownName ||
          Object.values(allowed).some((list) => list.includes(specifier));

        if (!ok) {
          problems.push({
            file: name,
            line,
            rule: "cross-package-css",
            message: `noExternal bundles the stylesheet "${specifier}" of another package; a new exception is the owner's decision (the \`crossPackageCss\` setting of \`blocks.lint\`)`,
          });
        }
      }
    }
  }

  return problems;
};
