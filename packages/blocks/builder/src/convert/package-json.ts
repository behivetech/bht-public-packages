import { existsSync, lstatSync, readFileSync } from "node:fs";
import { mkdir, symlink, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { CONVERT_PACKAGE_NAMES } from "../constants.js";
import { installCommand, rangeFor, workspaceCopyOf } from "./package-range.js";

const BUILD_CHECK = "block check && ";
const sortedByName = (
  entries: Record<string, string>,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)),
  );

/**
 * `entries` with `name` in it, sorted by name. A range the package already has is kept (a project outside the
 * workspace installed its own version, and `workspace:*` there would break its next install); a package that
 * does not list it gets the range `rangeFor` picks for its folder.
 */
const withDependency = (
  folder: string,
  entries: Record<string, string> | undefined,
  name: string,
): Record<string, string> =>
  sortedByName({
    ...entries,
    [name]: entries?.[name] ?? rangeFor(folder, name),
  });

interface Manifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  files?: string[];
  blocks?: { native?: boolean };
}

/**
 * Adds to the package what a block component's package has before its block is built, the way the generator
 * writes it (#573): `@behivetech/blocks.core` in the dependencies, `@behivetech/blocks.builder` in the
 * devDependencies (each with the range `rangeFor` picks unless the package already lists it, whose range is kept),
 * `block check &&` at the front of `build`, and the block's files in `files`. It is run before the
 * block builds, so a package that was not on blocks.core yet converts without a manual step. The native renderer's
 * fields (the `react-native` export, the peer, `native: true`) stay for the author who writes that renderer.
 *
 * @param folder The package folder.
 * @param base The component's file stem (`badge`).
 * @returns What was added, or `undefined` when there is no package.json or nothing to add.
 */
export const prepareManifest = async (
  folder: string,
  base: string,
): Promise<string | undefined> => {
  const path = join(folder, "package.json");
  let done: string | undefined;

  if (existsSync(path)) {
    const before = readFileSync(path, "utf8");
    const json = JSON.parse(before) as Manifest;
    const shipped = [
      `${base}.block.ts`,
      `${base}.block.css`,
      `${base}.block.web.ts`,
      ...(json.blocks?.native === false ? [] : [`${base}.block.native.ts`]),
    ];
    const files = json.files ?? [];
    const found = files.indexOf(`${base}.tsx`);
    const at = found === -1 ? files.length - 1 : found;

    json.dependencies = withDependency(
      folder,
      json.dependencies,
      CONVERT_PACKAGE_NAMES.blocksCore,
    );
    json.devDependencies = withDependency(
      folder,
      json.devDependencies,
      CONVERT_PACKAGE_NAMES.blocksBuilder,
    );
    if (json.scripts?.build && !json.scripts.build.startsWith(BUILD_CHECK)) {
      json.scripts.build = `${BUILD_CHECK}${json.scripts.build}`;
    }
    if (json.files) {
      json.files = [
        ...files.slice(0, at + 1),
        ...shipped.filter((file) => !files.includes(file)),
        ...files.slice(at + 1),
      ];
    }
    const after = `${JSON.stringify(json, null, 2)}\n`;

    if (after !== before) {
      await writeFile(path, after, "utf8");
      done = `package.json: ${CONVERT_PACKAGE_NAMES.blocksCore} and ${CONVERT_PACKAGE_NAMES.blocksBuilder} added, build runs block check, the block's files listed; run ${installCommand(folder)} to link them`;
    }
  }

  return done;
};

/**
 * Makes `@behivetech/blocks.core` resolvable from the package for the converter's own build, as the install
 * would link it, when it is not linked yet: a symlink in the package's `node_modules` to the workspace's copy
 * (which the install replaces with the same link). Nothing happens when it is linked, or when the package is not in
 * a workspace that holds blocks.core (an installed copy resolves as it is).
 *
 * @returns Whether a link was made.
 */
export const linkBlocksCore = async (folder: string): Promise<boolean> => {
  const core = workspaceCopyOf(folder, CONVERT_PACKAGE_NAMES.blocksCore);
  const link = join(folder, "node_modules", CONVERT_PACKAGE_NAMES.blocksCore);
  let linked = false;

  const present = (): boolean => {
    try {
      return lstatSync(link) !== undefined;
    } catch {
      return false;
    }
  };

  if (core && !present()) {
    await mkdir(dirname(link), { recursive: true });
    await symlink(relative(dirname(link), core), link, "dir");
    linked = true;
  }

  return linked;
};

/**
 * Updates the dependencies of the converted component's package (contract 11.2): `@behivetech/blocks.core` joins
 * them (keeping the range it has there), and `@behivetech/get-class-name` leaves when no other source file of the package still imports it. The
 * rest of the contract's package fields (`files`, `react-native`) are left for the author.
 *
 * @param folder The package folder.
 * @param sources The text of the package's source files, to see whether get-class-name is still used.
 * @returns What was done, or `undefined` when the folder has no package.json to change.
 */
export const updatePackageJson = async (
  folder: string,
  sources: readonly string[],
): Promise<string | undefined> => {
  const path = join(folder, "package.json");
  let done: string | undefined;

  if (existsSync(path)) {
    const json = JSON.parse(readFileSync(path, "utf8")) as {
      dependencies?: Record<string, string>;
    };
    const listed =
      json.dependencies?.[CONVERT_PACKAGE_NAMES.blocksCore] !== undefined;
    const dependencies = withDependency(
      folder,
      json.dependencies,
      CONVERT_PACKAGE_NAMES.blocksCore,
    );
    const stillUsed = sources.some((text) =>
      text.includes(CONVERT_PACKAGE_NAMES.getClassName),
    );

    if (!stillUsed) {
      delete dependencies[CONVERT_PACKAGE_NAMES.getClassName];
    }
    json.dependencies = dependencies;
    await writeFile(path, `${JSON.stringify(json, null, 2)}\n`, "utf8");
    done = `package.json: ${CONVERT_PACKAGE_NAMES.blocksCore} ${listed ? "kept in" : "added to"} dependencies${stillUsed ? "" : `, ${CONVERT_PACKAGE_NAMES.getClassName} removed`}; run ${installCommand(folder)}`;
  }

  return done;
};

const readManifest = (path: string): Record<string, unknown> => {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  } catch (error) {
    throw new Error(`${path} is not valid JSON: ${(error as Error).message}`);
  }
};

const namesIn = (value: unknown, name: string): boolean =>
  typeof value === "string"
    ? value === name || value.endsWith(`/${name}`)
    : typeof value === "object" && value !== null
      ? Object.values(value).some((member) => namesIn(member, name))
      : false;

/**
 * Whether the package's `exports` publish the stylesheet (Card exports `./card.module.scss` because Modal and
 * Drawer `@use` it): then other packages depend on it and it is not deleted.
 *
 * @returns The line of `package.json` that names it, or `undefined`.
 * @throws Error when the package.json is not valid JSON.
 */
export const exportedAt = (
  folder: string,
  name: string,
): number | undefined => {
  const path = join(folder, "package.json");
  let line: number | undefined;

  if (existsSync(path) && namesIn(readManifest(path).exports, name)) {
    line =
      readFileSync(path, "utf8")
        .split("\n")
        .findIndex((text) => text.includes(name)) + 1 || 1;
  }

  return line;
};

/**
 * Takes the stylesheet out of the package's `files` list, which every styled registry package has: the file
 * is going to be deleted, and npm would warn about a pattern that matches nothing.
 *
 * @returns Whether an entry was removed.
 * @throws Error when the package.json is not valid JSON.
 */
export const dropFromFiles = async (
  folder: string,
  name: string,
): Promise<boolean> => {
  const path = join(folder, "package.json");
  let changed = false;

  if (existsSync(path)) {
    const json = readManifest(path);
    const files = Array.isArray(json.files) ? (json.files as unknown[]) : [];
    const kept = files.filter(
      (entry) => entry !== name && entry !== `./${name}`,
    );

    if (kept.length !== files.length) {
      json.files = kept;
      await writeFile(path, `${JSON.stringify(json, null, 2)}\n`, "utf8");
      changed = true;
    }
  }

  return changed;
};

/**
 * Writes the package's `index.ts` re-exports of the component without a `.js` extension (`from "./button"`, as the
 * generator's template does): the native bundle resolves `./button` to `button.native.tsx`, and an old env would
 * bundle the web component for `./button.js`.
 *
 * @returns Whether `index.ts` changed.
 */
export const dropJsFromIndex = async (
  folder: string,
  base: string,
): Promise<boolean> => {
  const path = join(folder, "index.ts");
  let changed = false;

  if (existsSync(path)) {
    const before = readFileSync(path, "utf8");
    const after = before.replaceAll(`from "./${base}.js"`, `from "./${base}"`);

    if (after !== before) {
      await writeFile(path, after, "utf8");
      changed = true;
    }
  }

  return changed;
};
