import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { isOutputName } from "../file-filter.js";
import { CODE_EXTENSIONS, SEARCHED_EXTENSIONS } from "../constants.js";
import {
  GLOB_SYNTAX,
  nameOf,
  workspaceGlobs,
  workspaceRootOf,
} from "../workspace-root.js";

const extensions = (names: readonly string[]): RegExp =>
  new RegExp(`\\.(${names.join("|")})$`);

/** The files that can import a package: code, and the markup files of other frameworks. */
export const CODE_FILE = extensions(CODE_EXTENSIONS);

/** The files a search for a name reads: code, styles and data. */
const SOURCE = extensions([...CODE_EXTENSIONS, ...SEARCHED_EXTENSIONS]);

/**
 * The top folders of the workspace's package globs (`workspaceGlobs`), searched for a use of a stylesheet from
 * another package: `packages` for `packages/<glob>`, `tools` for `tools`. The search never reads less than the
 * workspace holds, so it does not use the member list (which leaves out what its reader does not know): when a
 * glob has no plain top folder (a wildcard, a brace, `?`, a class, `.` or `..`), or none can be read, the whole root
 * is searched and the search errs toward finding a reference. `!` globs are not applied: more is read, never less.
 */
const workspaceFolders = (root: string): string[] => {
  const folders = workspaceGlobs(root)
    .filter((glob) => !glob.startsWith("!"))
    .map((glob) => glob.split("/")[0] as string);
  const plain = (folder: string): boolean =>
    folder !== "" &&
    folder !== "." &&
    folder !== ".." &&
    !folder.includes("*") &&
    !GLOB_SYNTAX.test(folder);

  return folders.length > 0 && folders.every(plain)
    ? [...new Set(folders)].map((folder) => join(root, folder))
    : [root];
};

/** A place that still names a stylesheet. */
export interface Reference {
  readonly file: string;
  readonly line: number;
}

const hasFile = (dir: string, name: string): boolean =>
  existsSync(join(dir, name));

/** The folder of the package a file belongs to: the nearest one above it with a `package.json`, else the file's own. */
export const packageFolderOf = (file: string): string => {
  let dir = dirname(file);

  while (!hasFile(dir, "package.json") && dirname(dir) !== dir) {
    dir = dirname(dir);
  }

  return hasFile(dir, "package.json") ? dir : dirname(file);
};

const GIT_LIST_LIMIT = 256 * 1024 * 1024;

/**
 * The files git does not ignore under `root` (tracked, or new and not ignored), as absolute paths, so a
 * generated file that names the stylesheet (a docs index built from the guide) is not a reference. `undefined`
 * when `root` is not in a git work tree: then every file counts, and the search errs toward a reference.
 */
const unignoredFiles = (root: string): Set<string> | undefined => {
  const listed = spawnSync(
    "git",
    [
      "-C",
      root,
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
    ],
    { encoding: "utf8", maxBuffer: GIT_LIST_LIMIT },
  );

  return listed.status === 0
    ? new Set(
        listed.stdout
          .split("\0")
          .filter(Boolean)
          .map((file) => join(root, file)),
      )
    : undefined;
};

/** Whether `path` is a link that leads to a file (a dangling link or a link to a folder is not). */
const isFileLink = (path: string): boolean => {
  let file = false;

  try {
    file = statSync(path).isFile();
  } catch {
    file = false;
  }

  return file;
};

/**
 * Every source file under `folder`, build output left out. A link to a folder is not followed, so a loop of links
 * cannot run for ever; a link to a file is read when it leads to one.
 */
export const sourcesIn = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    let found: string[] = [];

    if (isOutputName(entry.name)) {
      found = [];
    } else if (entry.isDirectory()) {
      found = sourcesIn(path);
    } else if (
      SOURCE.test(entry.name) &&
      (entry.isFile() || isFileLink(path))
    ) {
      found = [path];
    }

    return found;
  });

/** The quote characters that open a string: single, double and template. */
const QUOTES = new Set(["'", '"', "`"]);

/** Whether `text` has `url(` ending at `at`: an unquoted address inside it may hold `//`. */
const opensUrl = (text: string, at: number): boolean =>
  text.slice(Math.max(0, at - 3), at + 1).toLowerCase() === "url(";

/**
 * The text with its comments blanked, keeping every line break so line numbers hold: `/* ... *\/` (across
 * lines too) and `// ...` to the end of the line. It reads the text as code, so a `/*` or `//` inside a
 * string (`"src/*"`, `"https://x"`, `` `//` ``) or an unquoted `url(...)` is not a comment; a string
 * ends at its closing quote (a `'` or `"` one also at the line end, so a stray quote cannot swallow the rest of
 * the file). A line that has a comment and then code keeps its code. When in doubt the text is kept, so the
 * search errs toward finding a reference.
 */
export const withoutComments = (text: string): string => {
  let out = "";
  let at = 0;
  let quote: string | undefined;
  let inUrl = false;

  while (at < text.length) {
    const char = text[at] as string;
    const next = text[at + 1];

    if (quote) {
      const ends = char === quote || (char === "\n" && quote !== "`");

      out += char;
      if (char === "\\" && next !== undefined && next !== "\n") {
        out += next;
        at += 1;
      } else if (ends) {
        quote = undefined;
      }
      at += 1;
    } else if (char === "/" && next === "*" && text[at - 1] !== "\\") {
      const end = text.indexOf("*/", at + 2);
      const stop = end === -1 ? text.length : end + 2;

      out += text.slice(at, stop).replace(/[^\n]/g, " ");
      at = stop;
    } else if (char === "/" && next === "/" && !inUrl && text[at - 1] !== ":") {
      const end = text.indexOf("\n", at);

      at = end === -1 ? text.length : end;
    } else {
      if (QUOTES.has(char)) {
        quote = char;
      } else if (char === "(" && opensUrl(text, at)) {
        inUrl = true;
      } else if (char === ")") {
        inUrl = false;
      }
      out += char;
      at += 1;
    }
  }

  return out;
};

const escaped = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether a line names the stylesheet by its file name, or by its stem (Sass resolves `@use "./x.module"`). */
const namesIt = (line: string, name: string): boolean =>
  line.includes(name) ||
  new RegExp(`[/"']${escaped(name.replace(/\.scss$/, ""))}["']`).test(line);

const linesNaming = (
  file: string,
  matches: (line: string) => boolean,
): Reference[] =>
  withoutComments(readFileSync(file, "utf8"))
    .split("\n")
    .flatMap((text, index) =>
      matches(text) ? [{ file, line: index + 1 }] : [],
    );

/**
 * Every line that still names `<name>.module.scss` outside comments: in the stylesheet's own package (an
 * import, a `@use` with or without the extension, a path), and in the other packages of the workspace (the top folders of its package globs) by its published path (`@scope/pkg/<name>.module.scss`) or a relative
 * path through the folder name (`../card/card.module.scss`). The package's own `package.json` is not
 * searched: `files` and `exports` are handled by `block convert` itself.
 *
 * @param stylesheet The `.module.scss` that was converted.
 */
export const referencesTo = (stylesheet: string): Reference[] => {
  const name = basename(stylesheet);
  const folder = packageFolderOf(stylesheet);
  const root = workspaceRootOf(stylesheet);
  const unignored = unignoredFiles(root ?? folder);
  const kept = (file: string): boolean => !unignored || unignored.has(file);
  const own = sourcesIn(folder).filter(
    (file) =>
      file !== stylesheet &&
      file !== join(folder, "package.json") &&
      kept(file),
  );
  const published = nameOf(folder);
  const through = [
    ...(published ? [`${published}/${name}`] : []),
    `${basename(folder)}/${name}`,
  ];
  const others = root
    ? [
        ...new Set(
          workspaceFolders(root)
            .filter((part) => existsSync(part))
            .flatMap(sourcesIn),
        ),
      ].filter((file) => !file.startsWith(`${folder}/`) && kept(file))
    : [];

  return [
    ...own.flatMap((file) => linesNaming(file, (line) => namesIt(line, name))),
    ...others.flatMap((file) =>
      linesNaming(file, (line) => through.some((path) => namesIt(line, path))),
    ),
  ];
};
