// The conventions a block and its component follow, as checks on one folder, which `block lint` runs
// (epic #561).
//
//   button.block.ts     export const button = defineBlock("BHT__Button", { … })
//   button.tsx          const [rootProps, childProps] = useBlock(button, { … })
//                       <button {...rootProps}><span {...childProps("label")} /></button>
//
// - The definition is an object written inside the `defineBlock(...)` call, in
//   a `*.block.ts` file that exports blocks and nothing else.
// - Every child and variant a block declares is used by a component file
//   beside it.
// - A block component puts `className` and `style` on an element only through
//   the props `useBlock` returns.
// - A block component takes the `styles` prop out of its props and passes it to
//   `useBlock`, so every block component accepts an override and `styles` never
//   reaches the DOM through `...rest`.
// - A component has a block or a `.module.scss`, never both.
// - The only `.css` beside a block is the one the build writes from it (`<name>.block.css`), or a file
//   named in the `handWrittenCss` setting.
// - No block sits beside a route file: a route folder (`app` or `pages`, at the package's root or under its `src`,
//   in a package that depends on Next or Expo Router) holds route files and plain code, and the page's markup
//   is a component outside it that the route file renders.
// - A renderer imports the module the builder wrote for its platform (`./<name>.block.web`, `./<name>.block.native`),
//   never the definition (`./<name>.block`), and never the module of the other platform (generated-imports.ts).
// - A native file imports no block of a web-only package, and no component imports another
//   package's stylesheet but the listed ones (packaging.ts).
//
// The types catch a wrong name while writing and the builder a wrong value at
// build time; these checks catch what neither sees. They read syntax only (no
// type checker), so they run in the pre-commit hook.

import { posix } from "node:path";
import { checkGeneratedImports } from "./generated-imports.ts";
import { readSourceFile, type SourceReading } from "./component.ts";
import {
  isBlockSpecifier,
  readBlockFile,
  type InsideEntry,
  type NamedEntry,
} from "./definition.ts";
import { selectorProblems, type ReachingEntry } from "./selector-keys.ts";
import {
  checkPackaging,
  type CrossPackageCss,
  type PackageManifest,
} from "./packaging.ts";
import {
  BLOCK_FILE,
  GENERATED,
  NOT_A_COMPONENT,
  SOURCE,
  mentionsIn,
  parse,
  type FileProblem,
  type Problem,
} from "./syntax.ts";
import type { Use } from "./uses.ts";

/** Where a folder is, and what the rules may know about it beyond its own files. */
export interface FolderContext {
  /** The folder, from the workspace root, with `/`: the key of a `handWrittenCss` entry is `<folder>/<file>`. */
  readonly folder?: string;
  /** Whether the folder is a route folder of its package (see `isRouteFolder`). */
  readonly inRouteFolder?: boolean;
  /** Whether the folder belongs to an app (see `isAppManifest`). */
  readonly inApp?: boolean;
  /** Whether the folder's package is native-only (see `isNativeOnlyManifest`): every renderer of it is a native one. */
  readonly nativeOnly?: boolean;
  /** The `package.json` of the folder's package, read for a folder that holds none of its own. */
  readonly manifest?: PackageManifest;
  /** The folder's path inside its package, with `/` (empty at the package root): a relative `inside` import must stay within the package. */
  readonly inPackage?: string;
  /** The parsed `package.json` of a workspace package by name. */
  readonly workspacePackage?: (name: string) => PackageManifest | undefined;
  /** The cross-package stylesheet imports packages may make (the `crossPackageCss` setting). */
  readonly crossPackageCss?: CrossPackageCss;
  /** The hand-written stylesheets allowed beside a block, by path from the workspace root (the `handWrittenCss` setting). */
  readonly handWrittenCss?: Readonly<Record<string, string>>;
  /** The block files whose `web` may keep selector keys, by path from the workspace root (the `reachingSelectors` setting). */
  readonly reachingSelectors?: Readonly<Record<string, ReachingEntry>>;
  /**
   * Files of other folders of the package that import a block of this folder (`../card/card.block`): a block
   * is used wherever it is imported, so what they ask of it counts as use here. Their own folders report
   * what is wrong in them.
   */
  readonly outsideSources?: readonly OutsideSource[];
}

/** A file of another folder, read for what it does with the blocks of this one. */
export interface OutsideSource {
  /** The file, from this folder (`../card-list/card-list.tsx`). */
  readonly name: string;
  readonly text: string;
  /** The block file of this folder an import specifier of that file names, or null. */
  readonly blockFileOf: (specifier: string) => string | null;
}

/** A source file of the folder, or of another that imports the folder's blocks, with what it does with them. */
type Source = SourceReading & {
  readonly name: string;
  readonly outside: boolean;
};

const FRAMEWORK_ROUTERS = ["next", "expo-router"] as const;
const APP_FRAMEWORKS = ["next", "expo", "expo-router"] as const;
const ROUTE_FOLDER_NAMES = /^(?:src\/)?(?:app|pages)(?:\/|$)/;

/** The package a module specifier names (`@scope/name/sub` is `@scope/name`), or `null` for a relative path. */
const packageOf = (specifier: string): string | null => {
  if (specifier.startsWith(".") || specifier.startsWith("/")) return null;
  const parts = specifier.split("/");

  return specifier.startsWith("@")
    ? parts.slice(0, 2).join("/")
    : (parts[0] ?? null);
};

/** What is wrong with an `inside` entry's `block`: it must be an imported block definition, from a path or a declared dependency. */
const insideProblem = (
  entry: InsideEntry,
  manifest: PackageManifest | undefined,
  inPackage: string | undefined,
): string | null => {
  let problem: string | null = null;

  if (entry.specifier === null) {
    problem =
      "its `block` is not a block definition imported into this file; import the other block's definition and name it";
  } else if (!isBlockSpecifier(entry.specifier)) {
    problem = `its \`block\` is imported from "${entry.specifier}", which is not a block definition file (name.block)`;
  } else {
    const owner = packageOf(entry.specifier);
    const leaves =
      owner === null &&
      inPackage !== undefined &&
      /^\.\.(\/|$)/.test(posix.join(inPackage, entry.specifier));
    const declared = new Set(
      ["dependencies", "peerDependencies", "devDependencies"].flatMap(
        (field) => {
          const list = manifest?.[field];

          return typeof list === "object" && list !== null
            ? Object.keys(list)
            : [];
        },
      ),
    );

    if (owner === null && (leaves || entry.specifier.startsWith("/"))) {
      problem = `its \`block\` is imported from "${entry.specifier}", which is outside this package; import it through a declared dependency`;
    } else if (owner !== null && !declared.has(owner)) {
      problem = `its \`block\` is imported from "${entry.specifier}", and ${owner} is not a dependency of this package; declare it in package.json`;
    }
  }

  return problem;
};

/** The names a `package.json` lists under `dependencies`: an app has its framework there, a library at most as a peer or a dev dependency. */
const dependencyNames = (manifest: PackageManifest): Set<string> => {
  const list = manifest.dependencies;

  return new Set(
    typeof list === "object" && list !== null ? Object.keys(list) : [],
  );
};

/** Whether a package is an app: it depends on Next, Expo or Expo Router. An app imports `styles.css`, not another package's component stylesheet. */
export const isAppManifest = (manifest: PackageManifest): boolean => {
  const names = dependencyNames(manifest);

  return APP_FRAMEWORKS.some((name) => names.has(name));
};

/**
 * Whether a package renders only on a device: it depends on React Native or Expo and on neither React DOM nor Next (a peer dependency on either counts as web).
 * Every renderer of it, whatever its file name, imports the native module of a block.
 */
export const isNativeOnlyManifest = (manifest: PackageManifest): boolean => {
  const names = dependencyNames(manifest);
  const peers = manifest.peerDependencies;
  const webNames = new Set([
    ...names,
    ...(typeof peers === "object" && peers !== null ? Object.keys(peers) : []),
  ]);

  return (
    ["react-native", "expo"].some((name) => names.has(name)) &&
    !["react-dom", "next"].some((name) => webNames.has(name))
  );
};

/**
 * Whether a folder is one of its package's route folders: `app` or `pages`, at the package's root (Expo Router, Next
 * without a `src` folder) or under its `src`, in a package that depends on Next or Expo Router. `src/apple`,
 * `src/components` and `app` in a package with no router are not.
 *
 * @param inPackage The folder from its package's root, with `/` (`src/app/blog`).
 * @param isApp Whether the project's own list of app folders puts the package in an app (the `appFolders` setting):
 *   when given, it replaces the dependency test.
 */
export const isRouteFolder = (
  inPackage: string,
  manifest: PackageManifest,
  isApp?: boolean,
): boolean => {
  const names = dependencyNames(manifest);
  const hasRouter = isApp ?? FRAMEWORK_ROUTERS.some((name) => names.has(name));

  return hasRouter && ROUTE_FOLDER_NAMES.test(inPackage);
};

/** `./button.block`, `./button.block.web`, `./button.block.native` (each with `.js` or `.ts`) name `button.block.ts`. */
const blockFileNamed = (specifier: string): string | null => {
  const match = /^\.\/([^/]+\.block)(?:\.(?:web|native))?(?:\.[jt]s)?$/.exec(
    specifier,
  );

  return match ? `${match[1]}.ts` : null;
};

/** The file of the folder a relative import names, or null. */
const sourceFileNamed = (
  specifier: string,
  files: Readonly<Record<string, string>>,
): string | null => {
  const base = specifier.slice(2).replace(/\.[jt]sx?$/, "");

  return [`${base}.ts`, `${base}.tsx`].find((name) => name in files) ?? null;
};

/**
 * The convention problems of one folder.
 *
 * @param files The folder's own files (not its subfolders'): name to text. Only `*.ts`, `*.tsx`, `*.module.scss`,
 *   `*.css` and `package.json` are read.
 * @param context Where the folder is and what the rules may know about it.
 * @returns In file order, then line order.
 */
export const checkBlockFolder = (
  files: Readonly<Record<string, string>>,
  context: FolderContext = {},
): FileProblem[] => {
  const names = Object.keys(files).sort();
  const textOf = (name: string): string => files[name] ?? "";
  const blockFiles = names.filter((name) => BLOCK_FILE.test(name));
  const problems: FileProblem[] = [];
  const report = (file: string, found: readonly Problem[]): void =>
    found.forEach((problem) => problems.push({ file, ...problem }));
  const blockFileOf = (specifier: string): string | null => {
    const name = blockFileNamed(specifier);

    return name !== null && blockFiles.includes(name) ? name : null;
  };
  // A file that names neither `defineBlock` nor a block file has nothing to
  // check, and most files in a folder without blocks are like that.
  const inFolder: Source[] = names
    .filter(
      (name) =>
        SOURCE.test(name) &&
        !BLOCK_FILE.test(name) &&
        !GENERATED.test(name) &&
        !NOT_A_COMPONENT.test(name) &&
        /defineBlock|\.block\b/.test(textOf(name)),
    )
    .map((name) => ({
      name,
      outside: false,
      ...readSourceFile(name, textOf(name), blockFileOf),
    }));
  // Another folder's file cannot be followed as far as one beside the block (a name it computes may be
  // written in a file the check does not read), so what it computes counts as opaque.
  const fromOutside: Source[] = (context.outsideSources ?? []).map((other) => {
    const reading = readSourceFile(other.name, other.text, other.blockFileOf);

    for (const use of reading.uses.values()) {
      use.opaqueChildren ||= use.dynamicChildren;
      use.opaqueVariants ||= use.dynamicVariants;
    }

    return { name: other.name, outside: true, ...reading };
  });
  const sources = [...inFolder, ...fromOutside];

  if (context.inRouteFolder) {
    const routeFiles = names.filter((name) =>
      /\.block\.(?:ts|css)$/.test(name),
    );

    for (const name of routeFiles) {
      problems.push({
        file: name,
        line: 1,
        rule: "block-beside-route",
        message: `${name} sits in a route folder; a route folder holds route files and plain code only, so move the block and the page's markup into a component outside it, and have the route file render that component`,
      });
    }
  }

  if (blockFiles.length > 0) {
    for (const name of names.filter((file) => file.endsWith(".css"))) {
      const generated = blockFiles.includes(name.replace(/\.css$/, ".ts"));
      const path = context.folder ? `${context.folder}/${name}` : name;
      const listed = Object.hasOwn(context.handWrittenCss ?? {}, path);

      if (!generated && !listed) {
        problems.push({
          file: name,
          line: 1,
          rule: "hand-written-css",
          message: `${name} is a hand-written stylesheet beside a block; a block's styles are in its .block.ts (the build writes <name>.block.css from it), so move them there, or list the file in the \`handWrittenCss\` setting of \`blocks.lint\` (the workspace root's package.json)`,
        });
      }
    }
  }

  for (const source of inFolder) {
    report(
      source.name,
      source.definitions.map((line) => ({
        line,
        rule: "block-outside-block-file",
        message:
          "defineBlock is called outside a *.block.ts file, where the builder does not look; move the block to <name>.block.ts",
      })),
    );
    report(
      source.name,
      source.aliased.map(({ line, specifier }) => ({
        line,
        rule: "block-import-path",
        message: `"${specifier}" is not a relative path, so what this file does with the block's names is not checked (a hook call without the styles prop still is); import a block as ./name.block`,
      })),
    );
    if (!source.importsBlock && source.aliased.length === 0) continue;
    report(
      source.name,
      source.attributes.map(({ line, name }) => ({
        line,
        rule: "class-outside-spread",
        message: `${name} is set by hand; a block component gives an element its ${name} only by spreading rootProps or childProps("name")`,
      })),
    );
    report(
      source.name,
      source.withoutStyles.map(({ line, hook }) => ({
        line,
        rule: "styles-not-passed",
        message: `${hook} is called without the component's \`styles\` prop: take \`styles\` out of the props (it would reach the DOM as an attribute through \`...rest\`) and pass it in the options, \`${hook}(block, variants, { className, styles })\``,
      })),
    );
    report(
      source.name,
      source.stylesheets.map(({ line, specifier }) => ({
        line,
        rule: "scss-and-block",
        message: `a block component imports "${specifier}"; its styles come from the block, so move them there and delete the stylesheet`,
      })),
    );
  }

  const mentions = new Map<string, Set<string>>();
  const mentionsOf = (name: string): Set<string> => {
    let found = mentions.get(name);

    if (!found) {
      found = mentionsIn(parse(name, textOf(name)));
      mentions.set(name, found);
    }

    return found;
  };

  for (const blockFile of blockFiles) {
    const { blocks, problems: found } = readBlockFile(
      blockFile,
      textOf(blockFile),
    );
    const stylesheet = blockFile.replace(BLOCK_FILE, ".module.scss");
    // A file of the folder that imports this block file by a path the check
    // does not resolve: already reported, and what it uses cannot be read.
    const unread = inFolder.some((source) =>
      source.aliased.some((alias) => alias.blockFile === blockFile),
    );

    if (stylesheet in files) {
      found.push({
        line: 1,
        rule: "scss-and-block",
        message: `${stylesheet} is beside this block; a component has a block or a stylesheet, never both: delete the stylesheet once the block holds its styles`,
      });
    }

    found.push(
      ...selectorProblems(
        blocks.flatMap((block) => block.webKeys),
        context.folder ? `${context.folder}/${blockFile}` : blockFile,
        context.reachingSelectors ?? {},
      ),
    );

    for (const block of blocks) {
      for (const entry of block.inside) {
        const problem = insideProblem(
          entry,
          context.manifest,
          context.inPackage,
        );

        if (problem !== null) {
          found.push({
            line: entry.line,
            rule: "inside-not-a-block",
            message: `${block.root}.${entry.name}: ${problem}`,
          });
        }
      }
    }

    for (const block of blocks) {
      if (block.exported.size === 0 || unread) continue;
      // every name the block is exported under, and the namespace
      const keys = [...block.exported, "*"].map((as) => `${blockFile}#${as}`);
      const any = (set: ReadonlySet<string> | ReadonlyMap<string, unknown>) =>
        keys.some((key) => set.has(key));
      const importers = sources.filter((source) => any(source.imported));

      if (importers.length === 0) {
        found.push({
          line: block.line,
          rule: "unused-block",
          message: `no component file in this folder imports ${block.root}; a block sits beside the component that uses it`,
        });
        continue;
      }
      const users = importers.filter((source) => any(source.uses));

      // Imported but never given to useBlock or resolveBlock here, or given
      // to something else as well (a `styles` override, a wrapper, a child
      // that calls the hook): whoever receives it may use any of its names.
      if (users.length === 0) continue;
      if (importers.some((source) => any(source.passedOn))) continue;
      const uses = users.flatMap((source) =>
        keys.flatMap((key) => source.uses.get(key) ?? []),
      );
      // Where a name the call does not spell out may be written: the files
      // that use the block and the folder's files they import (a props file).
      const reach = new Set(
        users
          .filter((source) => !source.outside)
          .flatMap((source) => [
            source.name,
            ...source.localImports.flatMap(
              (specifier) => sourceFileNamed(specifier, files) ?? [],
            ),
          ]),
      );
      const mentioned = (name: string): boolean =>
        [...reach].some((file) => mentionsOf(file).has(name));
      const unused = (
        kind: "children" | "variants",
        declared: readonly NamedEntry[],
        dynamic: "dynamicChildren" | "dynamicVariants",
      ): NamedEntry[] =>
        declared.filter(
          ({ name }) =>
            !uses.some((use: Use) => use[kind].has(name)) &&
            !(uses.some((use: Use) => use[dynamic]) && mentioned(name)),
        );
      // `VariantsOf<typeof card>` as a component's props: every variant is a
      // prop. `ChildNames<typeof card>`: a child's name comes in as a value.
      const everyVariant = sources.some((source) => any(source.variantTypes));
      const everyChild = sources.some((source) => any(source.childTypes));

      if (!everyChild && !uses.some((use) => use.opaqueChildren)) {
        for (const { name, line } of unused(
          "children",
          block.children,
          "dynamicChildren",
        )) {
          found.push({
            line,
            rule: "unused-child",
            message: `no component file asks for the child "${name}" of ${block.root} (childProps("${name}")); use it or delete it`,
          });
        }
      }
      if (!everyVariant && !uses.some((use) => use.opaqueVariants)) {
        for (const { name, line } of unused(
          "variants",
          block.variants,
          "dynamicVariants",
        )) {
          found.push({
            line,
            rule: "unused-variant",
            message: `no component file passes the variant "${name}" of ${block.root} to useBlock; use it or delete it (a name passed through a computed key must be written as a string in the component's files)`,
          });
        }
      }
    }
    report(
      blockFile,
      found.sort((a, b) => a.line - b.line),
    );
  }

  problems.push(...checkGeneratedImports(files, context.nativeOnly === true));
  problems.push(...checkPackaging(files, context));

  return problems.sort(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line,
  );
};
