import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { docsPathOf, workspacePackageDirs } from "./package-dirs.mjs";
import { readRecordFile, writeRecordFile } from "./record-file.mjs";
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
 * whatever else the working tree holds. A run that was killed outright leaves
 * the files rewritten and that state behind; the next run stops and names the
 * restore command (`RESTORE_COMMAND`).
 *
 * The paragraph rule is the one the docs site uses for its catalog cards: the
 * first paragraph after the H1 that is not a heading, list, table, comment or
 * code block, joined onto one line.
 */

/** Where the originals are kept while the files are rewritten, from the repository root. */
export const STATE_FILE = join(".publish", "prepare-state.json");

/** The command that puts the rewritten files back after a run that was killed. */
export const RESTORE_COMMAND =
  "node scripts/publish/prepare-publish.mjs --restore";

/** The only files this ever writes, by name. */
const REWRITABLE = new Set(["package.json", "README.md"]);

const isProse = (p) =>
  p &&
  !p.startsWith("#") &&
  !p.startsWith("<!--") &&
  !p.startsWith("|") &&
  !p.startsWith("-") &&
  !/^Docs:\s/.test(p);

export function readmeSummary(readme) {
  const paragraphs = readme
    .replace(/^#\s+.*\r?\n/, "")
    .replace(/```[\s\S]*?```/g, "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(isProse);
  return paragraphs[0]?.replace(/\s+/g, " ") ?? "";
}

/** The README with `Docs: <url>` as its own paragraph after the summary. */
export function withDocsLine(readme, url) {
  if (/^Docs:\s/m.test(readme)) return readme;
  const parts = readme.split(/(\n\s*\n)/);
  let inCode = false;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (/^\n\s*\n$/.test(part)) continue;
    const fences = (part.match(/```/g) ?? []).length;
    if (inCode) {
      if (fences % 2) inCode = false;
      continue;
    }
    if (fences % 2) {
      inCode = true;
      continue;
    }
    const text = part.trim();
    if (
      !text ||
      text.startsWith("#") ||
      !isProse(text) ||
      text.startsWith("```")
    )
      continue;
    parts.splice(i + 1, 0, `\n\nDocs: ${url}`);
    return parts.join("");
  }
  return readme;
}

/** The manifest with description and homepage set, the keys placed where the generators put them. */
const withPackageFields = (pkg, summary, url) => {
  const next = { ...pkg };
  if (summary && !summary.startsWith("TODO")) next.description = summary;
  if (url) next.homepage = url;
  if (JSON.stringify(next) === JSON.stringify(pkg)) return undefined;
  // Keep the keys where the generators put them: description after license, homepage after repository.
  const entries = Object.entries(pkg).filter(
    ([key]) => key !== "description" && key !== "homepage",
  );
  const place = (key, after) => {
    if (!(key in next)) return;
    const at = entries.findIndex(([k]) => k === after);
    entries.splice(at === -1 ? entries.length : at + 1, 0, [key, next[key]]);
  };
  place("description", "license");
  place("homepage", "repository");
  return `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`;
};

/** The files of one package directory that change, as `{ file, original, next }` entries. */
const changesFor = (root, dir) => {
  const pkgFile = join(dir, "package.json");
  const readmeFile = join(dir, "README.md");
  const text = readFileSync(pkgFile, "utf8");
  const pkg = JSON.parse(text);
  if (pkg.private) return { name: pkg.name, changes: [] }; // workspace-only, never published
  const readme = existsSync(readmeFile) ? readFileSync(readmeFile, "utf8") : "";
  const url = docsUrl(docsPathOf(root, dir)); // null for a package without a page on the site
  const changes = [];
  const manifest = withPackageFields(pkg, readmeSummary(readme), url);
  if (manifest !== undefined)
    changes.push({ file: pkgFile, original: text, next: manifest });
  const linked = url && readme ? withDocsLine(readme, url) : readme;
  if (linked !== readme)
    changes.push({ file: readmeFile, original: readme, next: linked });
  return { name: pkg.name, changes };
};

/** Whether a run left files rewritten (its state file is still there). */
export const hasPreparedState = (root) => existsSync(join(root, STATE_FILE));

/**
 * Rewrites the description, homepage and Docs line of the given packages for
 * a publish. The originals are saved before any file is written.
 *
 * @param {string} root repository root
 * @param {string[]} names the package names to prepare (the ones being published)
 * @returns {number} how many files were rewritten
 */
export const prepareForPublish = (root, names) => {
  siteUrl(); // an invalid BHT_DOCS_SITE_URL fails here, before anything is written
  if (hasPreparedState(root))
    throw new Error(
      `An earlier run left package files rewritten; restore them first with: ${RESTORE_COMMAND}`,
    );
  const wanted = new Set(names);
  const changes = workspacePackageDirs(root)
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
  changes.forEach(({ file, next }) => writeFileSync(file, next));
  return changes.length;
};

/**
 * Writes back the originals `prepareForPublish` saved, and removes the state.
 * Only files named `package.json` or `README.md` inside the repository are
 * written, whatever the state file says.
 *
 * @param {string} root repository root
 * @returns {number} how many files were restored
 */
export const restorePrepared = (root) => {
  const stateFile = join(root, STATE_FILE);
  if (!existsSync(stateFile)) return 0;
  const originals = readRecordFile(stateFile)?.originals ?? {};
  let restored = 0;
  for (const [relative, text] of Object.entries(originals)) {
    const file = resolve(root, relative);
    const inside = file.startsWith(`${root}/`) && !relative.startsWith("..");
    if (inside && REWRITABLE.has(basename(file)) && typeof text === "string") {
      writeFileSync(file, text);
      restored += 1;
    }
  }
  rmSync(stateFile);
  return restored;
};

const here = fileURLToPath(import.meta.url);
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === pathToFileURL(here).href
) {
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
