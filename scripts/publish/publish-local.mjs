import { MAX_PER_BATCH } from "./publish-batches.mjs";

/**
 * Helpers of `publish-updated.mjs` that are not about planning: the run's
 * arguments, the record it keeps, the tags it creates and the npmjs token it
 * reads (the record file itself: `record-file.mjs`). The planning lives in
 * `publish-batches.mjs`.
 */

/**
 * Reads `publish:updated` arguments.
 *
 * @param {string[]} argv
 * @returns {{ batch: number, dryRun: boolean }}
 */
export const parseArgs = (argv) => {
  const options = { batch: MAX_PER_BATCH, dryRun: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--batch" || arg.startsWith("--batch=")) {
      const value = arg === "--batch" ? argv[(index += 1)] : arg.slice(8);
      const size = Number(value);
      if (!Number.isInteger(size) || size < 1 || size > MAX_PER_BATCH) {
        throw new Error(
          `--batch takes a whole number from 1 to ${MAX_PER_BATCH}, got ${value}.`,
        );
      }
      options.batch = size;
    } else throw new Error(`Unknown argument ${arg}.`);
  }
  return options;
};

/**
 * The git tags to create after a publish, in the format changesets uses
 * (`@scope/name@1.2.0`): one per version this tool published (this run, or an
 * interrupted earlier run on the same commit) that the registry serves and
 * that has no tag yet. A version published some other way is left alone; one
 * that failed to publish is never tagged.
 *
 * @param {{ name: string, version: string }[]} packages the versions this tool published
 * @param {Set<string>} onRegistry names whose local version the registry serves
 * @param {Set<string>} existingTags `git tag -l` output
 * @returns {string[]}
 */
export const tagsToCreate = (packages, onRegistry, existingTags) =>
  packages
    .filter(({ name }) => onRegistry.has(name))
    .map(({ name, version }) => `${name}@${version}`)
    .filter((tag) => !existingTags.has(tag))
    .sort();

/**
 * The auth token an npmrc holds for one registry host, or undefined. A value
 * that names an environment variable (`${NPM_TOKEN}`) is not a token.
 *
 * @param {string} text npmrc contents
 * @param {string} host e.g. `registry.npmjs.org`
 * @returns {string | undefined}
 */
export const npmrcToken = (text, host) => {
  const key = `//${host}/:_authToken`;
  const value = text
    .split(/\r?\n/)
    .map((line) => line.split("="))
    .find(([name]) => name.trim() === key)
    ?.slice(1)
    .join("=")
    .trim();
  return value && !value.includes("${") ? value : undefined;
};

/**
 * Reads `NPM_TOKEN` and removes it from the environment, so no child process
 * (git, pnpm, node) inherits it; the publish step hands it to pnpm only
 * through a temporary npmrc.
 *
 * @param {Record<string, string | undefined>} [env]
 * @returns {string | undefined}
 */
export const takeToken = (env = process.env) => {
  const token = env.NPM_TOKEN;
  delete env.NPM_TOKEN;
  return token === "" ? undefined : token;
};

/**
 * The record a run keeps (`.publish/publish-record.json`, gitignored) and
 * resumes from: every package it published, which is what gets tagged. A run
 * on the same commit (a resumed one) adds to the earlier record; another
 * commit starts a new one. Only names of public workspace packages (`known`)
 * are kept, from the file and from the run alike, and anything in the file
 * that is not a list of strings is dropped: the file is never trusted to name
 * a package or a tag.
 *
 * @param {unknown} previous the parsed file, if any
 * @param {string} head the commit being published
 * @param {{ published?: string[] }} run names this run published
 * @param {Set<string>} known the public workspace package names
 * @returns {{ head: string, published: string[] }}
 */
export const runRecord = (previous, head, { published = [] }, known) => {
  const same = previous?.head === head;
  const names = (list) =>
    Array.isArray(list)
      ? list.filter((name) => typeof name === "string" && known.has(name))
      : [];
  return {
    head,
    published: [
      ...new Set([
        ...names(same ? previous.published : []),
        ...names(published),
      ]),
    ],
  };
};

/** The repository's tags, from `git tag -l`. */
export const gitTags = (capture) =>
  new Set(capture("git", ["tag", "-l"]).split("\n").filter(Boolean));

/**
 * Creates an annotated tag per name at HEAD. The tags stay local: pushing
 * them is the maintainer's step (README.md, "Publishing"). Nothing happens for
 * an empty list.
 *
 * @param {string[]} tags
 * @param {(command: string, args: string[]) => void} run
 * @param {(line: string) => void} [log]
 */
export const createTags = (tags, run, log = console.log) => {
  if (tags.length === 0) {
    log("Tags: nothing new to tag.");
    return;
  }
  tags.forEach((tag) => run("git", ["tag", "-a", tag, "-m", tag]));
  log(`Created ${tags.length} tag(s). Push them with: git push origin --tags`);
};
