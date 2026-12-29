import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createTags, gitTags, tagsToCreate } from "./publish-local.mjs";
import { survey } from "./publish-survey.mjs";

/**
 * Tag mode (`pnpm publish:updated --tags`): after a maintainer approved staged
 * versions, tags the commit this checkout is on with `<name>@<version>` for
 * every public package whose local version npmjs serves and that has no such
 * tag. It reads the registry (public answers only, no token), installs
 * nothing, builds nothing and runs no package script. A package whose
 * registry answer is not clear stops the run, as in a publish.
 */

/** Where the names of the tags a run created are written, one per line, from the repository root: a workflow pushes exactly those. */
export const CREATED_TAGS_FILE = join(".publish", "created-tags.txt");

/** Writes the names of the tags this run created (an empty file when it created none). */
const writeCreated = (ctx, tags) => {
  const file = join(ctx.root, CREATED_TAGS_FILE);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, tags.map((tag) => `${tag}\n`).join(""));
};

/**
 * The tag run, with the lock held and the checkout checked.
 *
 * @param {object} ctx the run's context
 */
export const runTagging = async (ctx) => {
  const { published } = await survey(ctx);
  const tags = tagsToCreate(
    ctx.names.map((name) => ({ name, version: ctx.versionOf(name) })),
    published,
    gitTags(ctx.capture),
  );
  if (ctx.options.dryRun) {
    ctx.log(`Tags it would create: ${tags.length}.`);
    tags.forEach((tag) => ctx.log(`  ${tag}`));
    ctx.log("Dry run: nothing tagged.");
  } else {
    createTags(
      tags,
      (command, args) => ctx.run(command, args),
      ctx.log,
      `Their names are in ${CREATED_TAGS_FILE}.`,
    );
    writeCreated(ctx, tags);
    tags.forEach((tag) => ctx.log(`Tagged: ${tag}`));
  }
};
