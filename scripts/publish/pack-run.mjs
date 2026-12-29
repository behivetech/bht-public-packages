import { assertStillCleanAt } from "./checkout-checks.mjs";
import {
  PACK_FOLDER,
  integrityOf,
  packPath,
  readTarball,
  resetPackFolder,
  tarballName,
  writeManifest,
} from "./pack-folder.mjs";
import { prepareForPublish, restorePrepared } from "./prepare-publish.mjs";
import { configEnv } from "./publish-session.mjs";
import {
  IGNORE_PNPMFILE,
  installAndBuild,
  assertBuilt,
  withBuildSession,
} from "./publish-steps.mjs";
import { survey } from "./publish-survey.mjs";

/**
 * Pack mode (`pnpm publish:updated --pack`): everything a staging run must
 * not do with a token in reach. It checks the checkout, asks npmjs which
 * versions it lacks, installs, builds, writes each package's description,
 * homepage and `Docs:` line exactly as a publish does (and puts the files
 * back), and packs each version into the pack folder with a manifest. It
 * never reads or needs an npm token.
 */

/** Packs one package, its files rewritten for the pack and put back after; returns its manifest entry. */
const packOne = (ctx, session, name) => {
  const entry = {
    name,
    version: ctx.versionOf(name),
    file: tarballName(name, ctx.versionOf(name)),
  };
  prepareForPublish(ctx.root, [name], ctx.dirs);
  try {
    ctx.run(
      "pnpm",
      [
        "pack",
        "--ignore-scripts",
        IGNORE_PNPMFILE,
        "--out",
        packPath(ctx, entry.file),
      ],
      { env: configEnv(session.emptyConfig), cwd: ctx.dirs.get(name) },
    );
  } finally {
    restorePrepared(ctx.root);
  }
  return { ...entry, integrity: integrityOf(readTarball(ctx, entry)) };
};

/** Installs, builds and packs everything the survey found; returns the manifest entries in dependency order. */
const buildAndPack = (ctx, ordered, head, release) =>
  withBuildSession(ctx, release, async (session) => {
    installAndBuild(ctx, ordered, session.emptyConfig);
    return ordered.map((name) => {
      assertStillCleanAt(ctx, head);
      assertBuilt(ctx, name);
      ctx.log(`Packing ${ctx.label(name)}.`);
      return packOne(ctx, session, name);
    });
  });

/**
 * The pack run, with the lock held and the checkout checked: the plan, then
 * (unless it is a dry run) the build and the tarballs.
 *
 * @param {object} ctx the run's context
 * @param {string | undefined} _token never used: a pack run needs none
 * @param {string} head the commit being packed
 * @param {() => void} release releases the run's lock
 */
export const runPacking = async (ctx, _token, head, release) => {
  const { ordered } = await survey(ctx);
  ctx.log(
    `${ordered.length} version(s) to pack${ordered.length === 0 ? "." : ":"}`,
  );
  ordered.forEach((name) => ctx.log(`  ${ctx.label(name)}`));
  if (ctx.options.dryRun) {
    ctx.log("Dry run: nothing built, packed or written.");
  } else {
    resetPackFolder(ctx);
    const entries =
      ordered.length > 0 ? await buildAndPack(ctx, ordered, head, release) : [];
    writeManifest(ctx, head, entries);
    entries.forEach((entry) =>
      ctx.log(`Packed ${entry.name}@${entry.version} ${entry.integrity}`),
    );
    ctx.log(`Done: packed ${entries.length} version(s) into ${PACK_FOLDER}.`);
  }
};
