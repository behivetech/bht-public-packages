import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import ts from "typescript";
import { NATIVE_SOURCE_EXTENSIONS, NATIVE_TYPES_FOLDER } from "../constants.js";
import { namedEntries, type NativeEntry } from "./entry-names.js";

const FROM_SPECIFIER = /(from\s+|import\()(["'])(\.{1,2}\/[^"']+)\2/g;
const SOURCE_EXTENSION = /\.(js|tsx?)$/;
const SIDE_EFFECT_IMPORT = /^import\s+["']\.{1,2}\/[^"']+["'];?\r?\n/gm;
const DECLARATION_EXTENSION = /\.d\.ts$/;
// a source file of any module kind: `.ts`, `.tsx`, `.js`, `.jsx` and their `.m` and `.c` forms; the group is the kind
const MODULE_SOURCE = /\.([mc]?)(?:tsx?|jsx?)$/;
// the declaration file of an `.mts` or `.cts` source, or an `.mjs` / `.cjs` import specifier; the group is the kind
const MODULE_KIND_FILE = /\.(?:d\.)?([mc])(?:ts|js)$/;
const NODE_MODULES_PART = `${sep}node_modules${sep}`;

/** Whether `target` is inside `folder`, compared by path segments. */
const isInside = (folder: string, target: string): boolean => {
  const from = relative(folder, target);

  return (
    from !== "" &&
    from !== ".." &&
    !from.startsWith(`..${sep}`) &&
    !isAbsolute(from)
  );
};

/** The entries `emitNativeDeclarations` takes: files (named by their path), or output names to files. */
export type NativeDeclarationEntries = NativeEntry;

/** The declaration file TypeScript writes for a source file, and the extension an import of it names. */
const declarationOf = (
  file: string,
): { path: string; importExtension: string } => {
  const kind = MODULE_SOURCE.exec(file)?.[1] ?? "";

  return {
    path: file.replace(MODULE_SOURCE, `.d.${kind}ts`),
    importExtension: kind ? `.${kind}js` : "",
  };
};

/**
 * Throws when the stub re-exporting an `.mts` entry would be read as CommonJS: it runs before `dist/native` is
 * touched, so a refused build leaves the folder as it was.
 */
const checkStub = (folder: string, name: string, file: string): void => {
  const types = typesFolder(folder);
  const { path, importExtension } = declarationOf(
    relative(folder, resolve(folder, file)),
  );

  if (
    importExtension === ".mjs" &&
    join(types, path) !== join(types, `${name}.d.ts`) &&
    !isModulePackage(folder)
  ) {
    throw new Error(
      `emitNativeDeclarations: the entry ${file} is an ES module file, and the stub dist/native/${name}.d.ts that re-exports it is read as CommonJS in a package without "type": "module" (TS1479 under node16 and nodenext); rename the entry to .ts or set "type": "module" in ${join(folder, "package.json")}`,
    );
  }
};

/**
 * Makes `dist/native/<name>.d.ts` exist for an entry. The program writes an entry's declaration at its own path
 * (`src/index.ts` is `dist/native/src/index.d.ts`), so an entry named `index` over `src/index.ts` gets a file
 * that re-exports it, with the default export when the entry has one (the checker says, not the text).
 *
 * @throws Error when the entry's declaration was not written: it would leave `exports` naming a file that is not there.
 */
const placeEntry = (
  folder: string,
  name: string,
  file: string,
  hasDefault: boolean,
): void => {
  const types = typesFolder(folder);
  const { path, importExtension } = declarationOf(
    relative(folder, resolve(folder, file)),
  );
  const own = join(types, path);
  const wanted = join(types, `${name}.d.ts`);

  if (!existsSync(own)) {
    throw new Error(
      `emitNativeDeclarations: no declaration was written for the entry ${file} (expected ${relative(folder, own)}) in ${folder}`,
    );
  }
  if (own !== wanted) {
    const stem = relative(dirname(wanted), own)
      .split(sep)
      .join("/")
      .replace(/\.d\.[mc]?ts$/, "");
    const from = `"${stem.startsWith(".") ? stem : `./${stem}`}${importExtension}"`;

    mkdirSync(dirname(wanted), { recursive: true });
    writeFileSync(
      wanted,
      `export * from ${from};\n${hasDefault ? `export { default } from ${from};\n` : ""}`,
    );
  }
};

/** Whether the package's `package.json` says `"type": "module"`: its `.d.ts` files are then ES modules. */
const isModulePackage = (folder: string): boolean => {
  const manifest = join(folder, "package.json");

  if (!existsSync(manifest)) {
    return false;
  }

  try {
    return (
      (JSON.parse(readFileSync(manifest, "utf8")) as { type?: unknown })
        .type === "module"
    );
  } catch (error) {
    throw new Error(
      `${manifest} is not valid JSON: ${(error as Error).message}`,
    );
  }
};

/** Where the native declarations go: `<folder>/dist/native`. */
const typesFolder = (folder: string): string =>
  join(folder, ...NATIVE_TYPES_FOLDER);

/**
 * The config the native program is read with: `tsconfig.native.json` when the package has one, else its
 * `tsconfig.json`. A package whose native renderers compose other components needs the native declarations of
 * those (`customConditions: ["react-native"]`), which would break the web files' types in the same program, so
 * its `tsconfig.json` leaves the native files out and this one holds them.
 */
const nativeConfigFile = (folder: string): string => {
  const own = join(folder, "tsconfig.native.json");

  return existsSync(own) ? own : join(folder, "tsconfig.json");
};

const formatHost = (folder: string): ts.FormatDiagnosticsHost => ({
  getCanonicalFileName: (name) => name,
  getCurrentDirectory: () => folder,
  getNewLine: () => "\n",
});

/**
 * The `.native.tsx` or `.native.ts` file a relative specifier means in the native program, as Metro picks it:
 * `./button` is `button.native.tsx` when that file exists. A native file's own twin import (`button.native.tsx`
 * importing a type from `./button`) means the web file, so the importer itself is never its own answer.
 */
export function nativeTwin(
  importer: string,
  specifier: string,
): string | undefined {
  let twin: string | undefined;

  if (specifier.startsWith(".")) {
    const stem = resolve(
      dirname(importer),
      specifier.replace(SOURCE_EXTENSION, ""),
    );

    // a file (`./card` is `card.native.tsx`) or a folder entry point (`./parts` is `parts/index.native.tsx`)
    twin = [stem, join(stem, "index")]
      .flatMap((base) =>
        NATIVE_SOURCE_EXTENSIONS.map((extension) => `${base}${extension}`),
      )
      .find((file) => file !== importer && existsSync(file));
  }

  return twin;
}

/** The compiler host's module resolution with `nativeTwin` ahead of TypeScript's own. */
const nativeResolver =
  (options: ts.CompilerOptions, host: ts.CompilerHost) =>
  (
    literals: readonly ts.StringLiteralLike[],
    containingFile: string,
  ): ts.ResolvedModuleWithFailedLookupLocations[] =>
    literals.map((literal) => {
      const twin = nativeTwin(containingFile, literal.text);

      return twin
        ? {
            resolvedModule: {
              resolvedFileName: twin,
              extension: twin.endsWith(".tsx")
                ? ts.Extension.Tsx
                : ts.Extension.Ts,
              isExternalLibraryImport: false,
            },
          }
        : ts.resolveModuleName(literal.text, containingFile, options, host);
    });

/** The compiler options of the native program, read from the package's config. */
const readOptions = (
  folder: string,
): { options: ts.CompilerOptions; ambient: string[] } => {
  const configFile = nativeConfigFile(folder);
  const config = ts.readConfigFile(configFile, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(
    config.config ?? {},
    ts.sys,
    folder,
  );
  const configErrors = [config.error, ...parsed.errors].filter(
    (error): error is ts.Diagnostic => error !== undefined,
  );

  if (configErrors.length > 0) {
    throw new Error(
      `${configFile}: ${ts.formatDiagnostics(configErrors, formatHost(folder))}`,
    );
  }

  return {
    options: {
      ...parsed.options,
      declaration: true,
      emitDeclarationOnly: true,
      noEmit: false,
      composite: false,
      incremental: false,
      rootDir: folder,
      outDir: typesFolder(folder),
      // a `declarationDir` or `outFile` of the package's own config would win over `outDir`
      declarationDir: typesFolder(folder),
      outFile: undefined,
      declarationMap: false,
      sourceMap: false,
    },
    // the config's ambient declarations (`global.d.ts`, the stylesheet typings) ride along with the entry
    ambient: parsed.fileNames.filter((file) => file.endsWith(".d.ts")),
  };
};

/**
 * Writes the declarations of the package's native entry to `dist/native/`: one `.d.ts` per source file the
 * native program reaches, `button.native.d.ts` for `button.native.tsx` and `button.d.ts` for the web file a
 * native file takes a type from. TypeScript's `moduleSuffixes` cannot do this: a `.native` file's import of its
 * web twin would resolve to itself. Each relative specifier in the output is rewritten to name the file it
 * resolved to (`./button` becomes `./button.native` in `index.d.ts`), so a consumer needs no suffix setting.
 *
 * @param folder The package folder, with its `tsconfig.json` (or `tsconfig.native.json`, which wins).
 * @param entries The entry files, relative to the folder: a list (each named by its path without the extension,
 * `src/index.ts` is `dist/native/src/index.d.ts`), or an object of output names to files
 * (`{ index: "src/index.ts" }` writes `dist/native/index.d.ts`, re-exporting the source's declaration), which is the
 * form to use for a source folder, since `exports` names `./dist/native/index.d.ts`.
 * @throws Error when the native program has a type error, or the config cannot be read.
 */
export function emitNativeDeclarations(
  packageFolder: string,
  entries: NativeDeclarationEntries = ["index.ts"],
): void {
  // a relative path or a trailing slash would otherwise never match the absolute names TypeScript emits
  const folder = resolve(packageFolder);
  const { options, ambient } = readOptions(folder);
  if (Array.isArray(entries) && entries.some((file) => isAbsolute(file))) {
    throw new Error(
      `emitNativeDeclarations: an entry in a list is a path from the package folder, not an absolute one (${(entries as readonly string[]).find((file) => isAbsolute(file))}); name it as an object entry to choose the output name`,
    );
  }
  const named = namedEntries(entries);
  const files = named.map(([, file]) => file);
  const host = ts.createCompilerHost(options);

  host.resolveModuleNameLiterals = nativeResolver(options, host);
  const program = ts.createProgram(
    [...files.map((file) => resolve(folder, file)), ...ambient],
    options,
    host,
  );
  const problems = ts
    .getPreEmitDiagnostics(program)
    .filter(
      (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
    );

  if (problems.length > 0) {
    throw new Error(ts.formatDiagnostics(problems, formatHost(folder)));
  }

  named.forEach(([name, file]) => checkStub(folder, name, file));
  rmSync(typesFolder(folder), { recursive: true, force: true });
  // a side-effect import of a relative file (`import "./card.block.css"`) carries no types and names a file
  // that is not in `dist/native/`, so it goes
  const rewrite = (text: string, source: string): string =>
    text
      .replace(SIDE_EFFECT_IMPORT, "")
      .replace(
        FROM_SPECIFIER,
        (match, lead: string, quote: string, specifier: string) => {
          const resolved =
            nativeTwin(source, specifier) ??
            ts.resolveModuleName(specifier, source, options, host)
              .resolvedModule?.resolvedFileName;
          let result = match;

          if (resolved && !resolved.includes(NODE_MODULES_PART)) {
            const stem = relative(dirname(source), resolved)
              .split(sep)
              .join("/")
              .replace(MODULE_KIND_FILE, ".$1js")
              .replace(DECLARATION_EXTENSION, "")
              .replace(SOURCE_EXTENSION, "");

            result = `${lead}${quote}${stem.startsWith(".") ? stem : `./${stem}`}${quote}`;
          }

          return result;
        },
      );

  program.emit(undefined, (fileName, text, _bom, _error, sources) => {
    const source = sources?.[0]?.fileName;

    if (
      source &&
      isInside(folder, source) &&
      !source.includes(NODE_MODULES_PART)
    ) {
      mkdirSync(dirname(fileName), { recursive: true });
      writeFileSync(fileName, rewrite(text, source));
    }
  });

  const checker = program.getTypeChecker();

  named.forEach(([name, file]) => {
    const source = program.getSourceFile(resolve(folder, file));
    const exported = source && checker.getSymbolAtLocation(source)?.exports;

    placeEntry(
      folder,
      name,
      file,
      exported?.has(ts.escapeLeadingUnderscores("default")) ?? false,
    );
  });
}
