import { rmSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./is-main.mjs";
import { docsPathOf, workspacePackageDirs } from "./package-dirs.mjs";
import {
  STATE_FOLDER,
  assertStateUntracked,
  readRecordFile,
  writeRecordFile,
} from "./record-file.mjs";
import {
  inspectPath,
  readRegularFile,
  requireRegularFile,
  writeRegularFile,
} from "./safe-files.mjs";
import { docsUrl, siteUrl } from "./site-url.mjs";

/**
 * Fills in what a published package should say about itself from the two
 * places that information already lives, so nothing is written twice in git:
 *
 * - `package.json#description` ← the README's first paragraph (the same
 *   sentence the docs site shows on the catalog card).
 * - `package.json#homepage` and a `Docs: <url>` line under that paragraph in
 *   the README ← the site URL plus the package's path, so the npm page links
 *   to the package's docs page. The site URL is `BHT_DOCS_SITE_URL` when set,
 *   else `registry.config.json#site.url` (`site-url.mjs`); an invalid
 *   `BHT_DOCS_SITE_URL` stops the run before any file is touched. Skipped
 *   when neither is set.
 *
 * `publish-updated.mjs` runs this for the packages it publishes, right before
 * the publish, and restores the files right after. The files are changed in
 * the working tree for the publish only: the originals are saved first, in
 * `.publish/prepare-state.json`, and restoring writes them back exactly,
 * whatever else the working tree holds. Every file is read and written
 * through `safe-files.mjs`, so a link in a package folder stops the run
 * before anything is written. A run that was killed outright leaves
 * the files rewritten and that state behind; the next run stops and names the
 * restore command (`RESTORE_COMMAND`).
 *
 * The paragraph rule is the one the docs site uses for its catalog cards: the
 * first paragraph after the H1 that is not a heading, list, table, comment or
 * code block, joined onto one line.
 */

/** Where the originals are kept while the files are rewritten, from the repository root. */
export const STATE_FILE = join(STATE_FOLDER, "prepare-state.json");

/** The command that puts the rewritten files back after a run that was killed. */
export const RESTORE_COMMAND =
  "node scripts/publish/prepare-publish.mjs --restore";

/** The only files this ever writes, by name. */
const REWRITABLE = new Set(["package.json", "README.md"]);

/** Where each manifest field goes: after this key, as the generators place them. */
const FIELD_PLACES = [
  ["description", "license"],
  ["homepage", "repository"],
];

const PARAGRAPH_BREAK = /^\n\s*\n$/;

const isProse = (p) =>
  p &&
  !p.startsWith("#") &&
  !p.startsWith("<!--") &&
  !p.startsWith("|") &&
  !p.startsWith("-") &&
  !/^Docs:\s/.test(p);

/**
 * The README's first prose paragraph after the title, on one line: the
 * sentence the docs site shows on the catalog card.
 *
 * @param {string} readme
 * @returns {string} empty when the README has none
 */
export const readmeSummary = (readme) => {
  const paragraphs = readme
    .replace(/^#\s+.*\r?\n/, "")
    .replace(/```[\s\S]*?```/g, "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(isProse);
  return paragraphs[0]?.replace(/\s+/g, " ") ?? "";
};

/** How many code fences a piece of text holds. */
const fenceCount = (text) => (text.match(/```/g) ?? []).length;

/** Whether a paragraph is prose that can carry the summary. */
const isSummaryParagraph = (text) =>
  Boolean(text) && !text.startsWith("```") && Boolean(isProse(text));

/** The index of the summary paragraph among the parts of a README split on paragraph breaks, or -1. Fenced code is skipped. */
const summaryIndex = (parts) => {
  let inCode = false;
  let found = -1;
  for (let index = 0; index < parts.length && found === -1; index += 1) {
    const part = parts[index];
    if (!PARAGRAPH_BREAK.test(part)) {
      const opensOrCloses = fenceCount(part) % 2 === 1;
      if (inCode) inCode = !opensOrCloses;
      else if (opensOrCloses) inCode = true;
      else if (isSummaryParagraph(part.trim())) found = index;
    }
  }
  return found;
};

/**
 * The README with `Docs: <url>` as its own paragraph after the summary.
 *
 * @param {string} readme
 * @param {string} url
 * @returns {string} the README itself when it has a Docs line already or no summary
 */
export const withDocsLine = (readme, url) => {
  const parts = readme.split(/(\n\s*\n)/);
  const at = /^Docs:\s/m.test(readme) ? -1 : summaryIndex(parts);
  if (at !== -1) parts.splice(at + 1, 0, `\n\nDocs: ${url}`);
  return at === -1 ? readme : parts.join("");
};

/** Puts one key into the entries after another key (at the end when that is missing). */
const placeAfter = (entries, key, after, value) => {
  const at = entries.findIndex(([name]) => name === after);
  entries.splice(at === -1 ? entries.length : at + 1, 0, [key, value]);
};

/**
 * The manifest text with description and homepage set, the keys placed where
 * the generators put them; undefined when nothing changes.
 *
 * @param {object} pkg the parsed manifest
 * @param {string} summary
 * @param {string | null} url
 * @returns {string | undefined}
 */
const withPackageFields = (pkg, summary, url) => {
  const next = { ...pkg };
  if (summary && !summary.startsWith("TODO")) next.description = summary;
  if (url) next.homepage = url;
  let text;
  if (JSON.stringify(next) !== JSON.stringify(pkg)) {
    const entries = Object.entries(pkg).filter(
      ([key]) => !FIELD_PLACES.some(([field]) => field === key),
    );
    FIELD_PLACES.filter(([field]) => field in next).forEach(([field, after]) =>
      placeAfter(entries, field, after, next[field]),
    );
    text = `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`;
  }
  return text;
};

/** The `{ file, original, next }` entries of a package whose files change. */
const fileChanges = ({ pkgFile, text, pkg, readmeFile, readme, url }) => {
  const changes = [];
  const manifest = withPackageFields(pkg, readmeSummary(readme), url);
  if (manifest !== undefined) {
    changes.push({ file: pkgFile, original: text, next: manifest });
  }
  const linked = url && readme ? withDocsLine(readme, url) : readme;
  if (linked !== readme) {
    changes.push({ file: readmeFile, original: readme, next: linked });
  }
  return changes;
};

/** The files of one package directory that change, as `{ name, changes }`; a private package changes nothing. */
const changesFor = (root, dir) => {
  const pkgFile = join(dir, "package.json");
  const readmeFile = join(dir, "README.md");
  const text = requireRegularFile(root, pkgFile);
  const pkg = JSON.parse(text);
  let changes = [];
  if (!pkg.private) {
    const readme = readRegularFile(root, readmeFile) ?? "";
    const url = docsUrl(docsPathOf(root, dir)); // null for a package without a page on the site
    changes = fileChanges({ pkgFile, text, pkg, readmeFile, readme, url });
  }
  return { name: pkg.name, changes };
};

/**
 * Whether a run left files rewritten (its state file is still there). Throws
 * when the state file or its folder is a link.
 *
 * @param {string} root repository root
 * @returns {boolean}
 */
export const hasPreparedState = (root) =>
  inspectPath(root, join(root, STATE_FILE)) !== "missing";

/** The package directories to prepare: the given ones by name, else every one the workspace holds. */
const directoriesOf = (root, names, dirs) =>
  dirs === undefined
    ? workspacePackageDirs(root)
    : names.map((name) => dirs.get(name)).filter(Boolean);

/**
 * Rewrites the description, homepage and Docs line of the given packages for
 * a publish. The originals are saved before any file is written.
 *
 * @param {string} root repository root
 * @param {string[]} names the package names to prepare (the ones being published)
 * @param {Map<string, string>} [dirs] each package's folder by name, when the caller has it: only those folders are read
 * @returns {number} how many files were rewritten
 */
export const prepareForPublish = (root, names, dirs) => {
  siteUrl(); // an invalid site address fails here, before anything is written
  assertStateUntracked(root);
  if (hasPreparedState(root)) {
    throw new Error(
      `An earlier run left package files rewritten; restore them first with: ${RESTORE_COMMAND}`,
    );
  }
  const wanted = new Set(names);
  const changes = directoriesOf(root, names, dirs)
    .map((dir) => changesFor(root, dir))
    .filter(({ name }) => wanted.has(name))
    .flatMap((entry) => entry.changes);
  const originals = Object.fromEntries(
    changes.map(({ file, original }) => [
      file.slice(root.length + 1),
      original,
    ]),
  );
  writeRecordFile(join(root, STATE_FILE), { originals });
  changes.forEach(({ file, next }) => writeRegularFile(root, file, next));
  return changes.length;
};

/** Whether a saved original may be written back: inside the repository, one of the two files, and text. */
const isRestorable = (root, relativePath, text) => {
  const file = resolve(root, relativePath);
  return (
    file.startsWith(`${root}/`) &&
    !relativePath.startsWith("..") &&
    REWRITABLE.has(basename(file)) &&
    typeof text === "string"
  );
};

/**
 * Writes back the originals `prepareForPublish` saved, and removes the state.
 * Only files named `package.json` or `README.md` inside the repository are
 * written, whatever the state file says, and never through a link.
 *
 * @param {string} root repository root
 * @returns {number} how many files were restored
 */
export const restorePrepared = (root) => {
  const stateFile = join(root, STATE_FILE);
  let restored = 0;
  if (hasPreparedState(root)) {
    assertStateUntracked(root);
    const originals = readRecordFile(stateFile)?.originals ?? {};
    for (const [relativePath, text] of Object.entries(originals)) {
      if (isRestorable(root, relativePath, text)) {
        writeRegularFile(root, resolve(root, relativePath), text);
        restored += 1;
      }
    }
    rmSync(stateFile);
  }
  return restored;
};

const here = fileURLToPath(import.meta.url);
if (isMain(import.meta.url)) {
  const root = resolve(dirname(here), "..", "..");
  if (!process.argv.includes("--restore")) {
    console.error(
      "prepare-publish: run `pnpm publish:updated`; this file only takes --restore.",
    );
    process.exitCode = 1;
  } else {
    console.log(`prepare-publish: restored ${restorePrepared(root)} file(s)`);
  }
}
