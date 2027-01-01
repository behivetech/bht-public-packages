import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";

const SCOPE_PREFIX = "@behivetech/";
const STYLESHEET_EXPORT = "./styles.css";

/**
 * The order the packages' stylesheets are joined in, lowest layer first: the
 * icon base, then the atoms that build on it, up to the templates. Equal rules
 * in two packages resolve by position, so this keeps a template's styles after
 * the atoms it composes. A package in a category not listed here fails the
 * build: a new category must be placed on purpose.
 */
export const CATEGORY_ORDER = [
  "icons",
  "atoms",
  "forms",
  "molecules",
  "organisms",
  "templates",
] as const;

interface PackageJson {
  name?: string;
  exports?: Record<string, unknown>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

/** One package's stylesheet, found through this package's own dependencies. */
export interface PackageStylesheet {
  name: string;
  css: string;
}

const readPackageJson = (dir: string): PackageJson =>
  JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as PackageJson;

/** `@behivetech/atoms.card` is in category `atoms`. */
const categoryOf = (name: string): string =>
  name.slice(SCOPE_PREFIX.length).split(".")[0] ?? "";

/**
 * Sorts package names into bundle order: category by `CATEGORY_ORDER`, then
 * name.
 *
 * @throws {Error} Naming a package whose category is not in `CATEGORY_ORDER`.
 */
export const sortByCategory = (names: string[]): string[] => {
  const rank = (name: string): number => {
    const index = CATEGORY_ORDER.indexOf(
      categoryOf(name) as (typeof CATEGORY_ORDER)[number],
    );

    if (index === -1) {
      throw new Error(
        `${name} is in a category the bundle does not order; add "${categoryOf(name)}" to CATEGORY_ORDER.`,
      );
    }

    return index;
  };

  // Rank every name up front: a sort of one name never calls its comparator.
  const ranks = new Map(names.map((name) => [name, rank(name)]));

  return [...names].sort(
    (a, b) => (ranks.get(a) ?? 0) - (ranks.get(b) ?? 0) || a.localeCompare(b),
  );
};

/**
 * The `@behivetech/*` packages this package lists that export `./styles.css`:
 * the list the bundle holds. They are `devDependencies`, so installing the
 * stylesheet pulls only the CSS; a release that includes one of them, directly
 * or as a dependent, also releases this package (`scripts/lib/styled-changesets.mjs` enforces it).
 *
 * @param packageDir This package's folder, whose `node_modules` holds the workspace links.
 */
export const declaredStyledPackages = (packageDir: string): string[] => {
  const { dependencies, devDependencies } = readPackageJson(packageDir);

  return sortByCategory(
    Object.keys({ ...dependencies, ...devDependencies }).filter(
      (name) =>
        name.startsWith(SCOPE_PREFIX) &&
        typeof readPackageJson(join(packageDir, "node_modules", name))
          .exports?.[STYLESHEET_EXPORT] === "string",
    ),
  );
};

/**
 * Reads the built stylesheet of every declared styled package, in bundle
 * order. A package that exports `./styles.css` and has none built is an error:
 * nothing is skipped silently.
 *
 * @param packageDir This package's folder, whose `node_modules` holds the workspace links.
 * @throws {Error} Naming a package whose built stylesheet is missing.
 */
export const readStylesheets = (packageDir: string): PackageStylesheet[] =>
  declaredStyledPackages(packageDir).map((name) => {
    const dir = join(packageDir, "node_modules", name);
    const exported = readPackageJson(dir).exports?.[STYLESHEET_EXPORT];
    const file = join(dir, String(exported));

    if (!existsSync(file)) {
      throw new Error(
        `${name} has no built stylesheet at ${file}; build it first.`,
      );
    }

    return { name, css: readFileSync(file, "utf8") };
  });

const CHARSET_RULE = /^@charset\s+"[^"]*";\s*/im;
const BUNDLE_CHARSET = '@charset "UTF-8";\n';

/**
 * Joins the stylesheets into one, each under a comment naming its package.
 * Per-package `@charset` rules are dropped (one in the middle of a file means
 * nothing) and a single one leads the bundle when any package had it. The
 * result must parse. A declared package with no built stylesheet is caught
 * earlier, by `readStylesheets`.
 *
 * @param sheets The stylesheets to join, in order.
 * @throws {Error} When the combined CSS does not parse.
 */
export const combineStylesheets = (sheets: PackageStylesheet[]): string => {
  const hasCharset = sheets.some((sheet) => CHARSET_RULE.test(sheet.css));
  const body = sheets
    .map(
      (sheet) =>
        `/* ${sheet.name} */\n${sheet.css.replace(new RegExp(CHARSET_RULE, "gim"), "").trim()}\n`,
    )
    .join("\n");
  const combined = `${hasCharset ? BUNDLE_CHARSET : ""}${body}`;

  postcss.parse(combined);

  return combined;
};
