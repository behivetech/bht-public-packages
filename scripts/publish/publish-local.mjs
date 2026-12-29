import { MAX_PER_BATCH } from "./publish-batches.mjs";

/**
 * Helpers of `publish-updated.mjs` that are not about planning: the run's
 * arguments, the record it keeps and the tags it creates (the record file
 * itself: `record-file.mjs`; the token: `npm-token.mjs`). The planning lives
 * in `publish-batches.mjs`.
 */

/** `--batch=N`, the one-argument spelling of the batch size. */
const BATCH_PREFIX = "--batch=";

/**
 * Reads `publish:updated` arguments.
 *
 * @param {string[]} argv
 * @returns {{ batch: number, dryRun: boolean, pack?: true, stage?: true, tags?: true }} `pack`, `stage` and `tags` are there only when `--pack`, `--stage` or `--tags` was given
 */
export const parseArgs = (argv) => {
  const options = { batch: MAX_PER_BATCH, dryRun: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--stage") options.stage = true;
    else if (arg === "--tags") options.tags = true;
    else if (arg === "--pack") options.pack = true;
    else if (arg === "--batch" || arg.startsWith(BATCH_PREFIX)) {
      const value =
        arg === "--batch" ? argv[(index += 1)] : arg.slice(BATCH_PREFIX.length);
      const size = Number(value);
      if (!Number.isInteger(size) || size < 1 || size > MAX_PER_BATCH) {
        throw new Error(
          `--batch takes a whole number from 1 to ${MAX_PER_BATCH}, got ${value}.`,
        );
      }
      options.batch = size;
    } else throw new Error(`Unknown argument ${arg}.`);
  }
  const modes = ["pack", "stage", "tags"].filter((mode) => options[mode]);
  if (modes.length > 1) {
    throw new Error(`--${modes[0]} and --${modes[1]} cannot be used together.`);
  }
  return options;
};

/**
 * The git tags to create after a publish, `<name>@<version>`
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

/** Keeps the names that are a string and a public workspace package; anything else is dropped. */
const knownNames = (list, known) =>
  Array.isArray(list)
    ? list.filter((name) => typeof name === "string" && known.has(name))
    : [];

/** Keeps `name -> version` entries of a map for the given names, when the version is a string. */
const knownVersions = (map, names) =>
  Object.fromEntries(
    Object.entries(map !== null && typeof map === "object" ? map : {}).filter(
      ([name, version]) => names.includes(name) && typeof version === "string",
    ),
  );

/**
 * The record a run keeps (`.publish/publish-record.json`, gitignored) and
 * resumes from: every package it published and the version of each, which is
 * what gets tagged. A run on the same commit (a resumed one) adds to the
 * earlier record; another commit starts a new one (`untaggedFromEarlierRun`
 * says what that leaves behind). Only names of public workspace packages
 * (`known`) are kept, from the file and from the run alike, and anything in
 * the file that is not a list of strings is dropped: the file is never
 * trusted to name a package or a tag.
 *
 * @param {unknown} previous the parsed file, if any
 * @param {string} head the commit being published
 * @param {{ published?: string[], versions?: Record<string, string> }} run names (and their versions) this run published
 * @param {Set<string>} known the public workspace package names
 * @returns {{ head: string, published: string[], versions: Record<string, string> }}
 */
export const runRecord = (
  previous,
  head,
  { published = [], versions = {} },
  known,
) => {
  const same = previous?.head === head;
  const names = [
    ...new Set([
      ...knownNames(same ? previous.published : [], known),
      ...knownNames(published, known),
    ]),
  ];
  return {
    head,
    published: names,
    versions: knownVersions(
      { ...(same ? previous.versions : {}), ...versions },
      names,
    ),
  };
};

/**
 * What an earlier run on another commit published and never tagged. The
 * record on disk is replaced when HEAD changes, so a version it names that
 * has no tag would otherwise stay untagged for good.
 *
 * @param {unknown} previous the parsed record file, if any
 * @param {string} head the commit being published
 * @param {Set<string>} known the public workspace package names
 * @param {Set<string>} existingTags `git tag -l` output
 * @returns {{ head: string, tags: string[] } | undefined} undefined when nothing is left untagged
 */
export const untaggedFromEarlierRun = (previous, head, known, existingTags) => {
  const earlier = typeof previous?.head === "string" ? previous.head : head;
  const names = earlier === head ? [] : knownNames(previous.published, known);
  const tags = names
    .map((name) =>
      typeof previous.versions?.[name] === "string"
        ? `${name}@${previous.versions[name]}`
        : name,
    )
    .filter((tag) => !existingTags.has(tag));
  return tags.length > 0 ? { head: earlier, tags } : undefined;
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
 * @param {string} [hint] what the closing line says to do next
 */
export const createTags = (
  tags,
  run,
  log = console.log,
  hint = "Push them with: git push origin --tags",
) => {
  if (tags.length === 0) {
    log("Tags: nothing new to tag.");
  } else {
    tags.forEach((tag) => run("git", ["tag", "-a", tag, "-m", tag]));
    log(`Created ${tags.length} tag(s). ${hint}`);
  }
};
