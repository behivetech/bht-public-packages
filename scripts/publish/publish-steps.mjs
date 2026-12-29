import { rmSync } from "node:fs";
import { join } from "node:path";
import { buildClosure } from "./publish-batches.mjs";
import { gitTags, tagsToCreate } from "./publish-local.mjs";
import { prepareForPublish, restorePrepared } from "./prepare-publish.mjs";
import { configEnv, withTokenFile } from "./publish-session.mjs";
import { currentRecord } from "./run-record.mjs";

/**
 * The steps of a real run that touch pnpm: install and build, one publish,
 * and what a dry run reports in place of them.
 */

/** How many tags a dry run lists by name. */
const TAGS_SHOWN = 5;

/** Passed to every pnpm call: a `pnpmfile` a release brought in must not run, whatever the workspace file says. */
export const IGNORE_PNPMFILE ="--ignore-pnpmfile";

/** The value of every `--registry` argument: the run's one registry, with one trailing slash. */
export const registryArgument = (ctx) => `${ctx.registry.replace(/\/+$/, "")}/`;
/** Installs from the lockfile and builds only the packages to publish and what they need, from a clean `dist/`. The built set is kept: nothing else is published. */
export const installAndBuild = (ctx, ordered, emptyConfig) => {
  const env = configEnv(emptyConfig);
  const closure = buildClosure(ordered, ctx.manifests);
  ctx.run("pnpm", ["install", "--frozen-lockfile", IGNORE_PNPMFILE], { env });
  closure.forEach((name) =>
    rmSync(join(ctx.dirs.get(name), "dist"), { recursive: true, force: true }),
  );
  ctx.run(
    "pnpm",
    [
      IGNORE_PNPMFILE,
      "-r",
      ...ordered.flatMap((name) => ["--filter", `${name}...`]),
      "run",
      "build",
    ],
    { env },
  );
  closure.forEach((name) => ctx.built.add(name));
};

/** Stops before publishing a name the build did not cover: its `dist/` would be whatever was on disk. */
export const assertBuilt = (ctx, name) => {
  if (!ctx.built.has(name)) {
    throw new Error(
      `${ctx.label(name)} was not in the build this run made; nothing is published that was not built. Run the command again.`,
    );
  }
};

/** The pnpm words that send a package to the registry for a real publish, and to its staging area for a staged one. */
const PUBLISH_WORDS = ["publish"];
const STAGE_WORDS = ["stage", "publish"];

/** The `pnpm publish` (or `pnpm stage publish`) call: no lifecycle scripts and no pnpmfile run while the token's npmrc exists. */
const publishCommand = (ctx, session, token, name, words) =>
  withTokenFile(
    { tmp: session.tmp, host: new URL(ctx.registry).host, token },
    (file) =>
      ctx.run(
        "pnpm",
        [
          ...words,
          "--no-git-checks",
          "--ignore-scripts",
          IGNORE_PNPMFILE,
          "--access",
          "public",
          "--registry",
          registryArgument(ctx),
        ],
        { env: configEnv(file), cwd: ctx.dirs.get(name) },
      ),
  );

/** Sends one package with the given pnpm words: its files are rewritten for the call, the token exists only while pnpm runs, both are gone after. */
const sendOne = (ctx, send, name) => {
  ctx.log(`${send.gerund} ${ctx.label(name)}.`);
  prepareForPublish(ctx.root, [name], ctx.dirs);
  try {
    publishCommand(ctx, send.session, send.token, name, send.words);
  } finally {
    restorePrepared(ctx.root);
  }
};

/** Publishes one package. */
export const publishOne = (ctx, session, token, name) => {
  const send = { session, token, words: PUBLISH_WORDS, gerund: "Publishing" };
  sendOne(ctx, send, name);
};

/** Stages one package: uploads it to npm's staging area, where it waits for a maintainer's approval. */
export const stageOne = (ctx, session, token, name) => {
  const send = { session, token, words: STAGE_WORDS, gerund: "Staging" };
  sendOne(ctx, send, name);
};

/** The dry run's closing lines: the tags a real run would create. */
export const describeDryRun = (ctx, first, head) => {
  const recorded = currentRecord(ctx, head, {
    published: first.ordered,
    versions: Object.fromEntries(
      first.ordered.map((name) => [name, ctx.versionOf(name)]),
    ),
  });
  const tags = tagsToCreate(
    recorded.published.map((name) => ({ name, version: ctx.versionOf(name) })),
    new Set([...first.published, ...first.ordered]),
    gitTags(ctx.capture),
  );
  const more = tags.length > TAGS_SHOWN ? ", ..." : "";
  const shown = tags.slice(0, TAGS_SHOWN).join(", ");
  ctx.log(
    `Tags it would create afterwards: ${tags.length}${tags.length > 0 ? ` (${shown}${more})` : ""}.`,
  );
  ctx.log("Dry run: nothing published, nothing tagged.");
};
