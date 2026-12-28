import { readdirSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { RESTORE_COMMAND, hasPreparedState } from "./prepare-publish.mjs";
import { inspectPath, readRegularFile } from "./safe-files.mjs";

/**
 * What makes a checkout the wrong place to publish from, asked at the start
 * and again before every package: a sync during the 620 s wait can swap the
 * manifests under a build that was made for the old ones.
 */

const NPMRC_NAME = ".npmrc";
const PNPMFILE_PREFIX = ".pnpmfile.";
const SETTINGS_FILES = ["pnpm-workspace.yaml", "package.json"];
/** A key (plain or quoted) that makes pnpm load a file or a package as code. */
const CODE_LOADING_SETTING =
  /(^|[\s{,])["']?(pnpmfile|globalPnpmfile|configDependencies)["']?\s*:/i;

/** Fetches `main` and the tags; false when the connection fails. */
const fetchMain = (ctx) => {
  let fetched = true;
  try {
    ctx.git(["fetch", "--quiet", "--tags", "origin", "main"]);
  } catch {
    fetched = false;
  }
  return fetched;
};

/**
 * Everything that makes this checkout the wrong place to publish from, as
 * sentences: files left rewritten, no connection, a dirty tree, HEAD not at
 * `origin/main`.
 *
 * @param {object} ctx the run's context
 * @returns {string[]}
 */
export const checkoutProblems = (ctx) => {
  const problems = [];
  if (hasPreparedState(ctx.root)) {
    problems.push(
      `An earlier run was cut off and left package files rewritten; put them back with: ${RESTORE_COMMAND}`,
    );
  } else {
    const fetched = fetchMain(ctx);
    if (!fetched)
      problems.push("origin/main could not be fetched; check the connection.");
    if (ctx.capture("git", ["status", "--porcelain"]) !== "") {
      problems.push("The checkout is not clean; commit or stash first.");
    }
    if (
      fetched &&
      ctx.capture("git", ["rev-parse", "HEAD"]) !== ctx.originMain()
    ) {
      problems.push("HEAD is not origin/main; check out an up-to-date main.");
    }
  }
  return problems;
};

/** Stops (or, on a dry run, warns) about everything that makes this checkout the wrong place to publish from. */
export const assertCheckout = (ctx) => {
  const problems = checkoutProblems(ctx);
  if (problems.length > 0 && !ctx.options.dryRun) {
    throw new Error(problems.join(" "));
  }
  problems.forEach((problem) => ctx.log(`Dry run, warning: ${problem}`));
};

/**
 * Asks again, before one more package goes out, whether the checkout is still
 * the one the run started on: the same commit, at `origin/main`, with a clean tree.
 *
 * @param {object} ctx the run's context
 * @param {string} head the commit the run started on
 */
export const assertStillCleanAt = (ctx, head) => {
  const problems = checkoutProblems(ctx);
  if (ctx.capture("git", ["rev-parse", "HEAD"]) !== head) {
    problems.push("HEAD moved since the run started.");
  }
  if (problems.length > 0) {
    throw new Error(
      `${problems.join(" ")} Nothing more was published; run the command again.`,
    );
  }
};

/** Folder entries are compared in lower case: macOS and Windows load `.NPMRC` and `.PNPMFILE.cjs` as well. */
const isNpmrc = (name) => name.toLowerCase() === NPMRC_NAME;
const isPnpmfile = (name) => name.toLowerCase().startsWith(PNPMFILE_PREFIX);

/** The project files that could carry or override the token, or run code while it exists: a `.npmrc` at the root or in a package, a root `.pnpmfile.*`, in any letter case. */
const configFilesIn = (root, dirs) => [
  ...[root, ...dirs.values()].flatMap((dir) =>
    readdirSync(dir)
      .filter(isNpmrc)
      .map((name) => join(dir, name)),
  ),
  ...readdirSync(root)
    .filter(isPnpmfile)
    .map((name) => join(root, name)),
];

/** The root files where pnpm settings live: the workspace file and `package.json`, in any letter case. */
const settingsFilesIn = (root) =>
  readdirSync(root)
    .filter((name) => SETTINGS_FILES.includes(name.toLowerCase()))
    .map((name) => join(root, name));

/** The setting that makes pnpm load code from the checkout, found in a root settings file; undefined when none is set. */
const codeLoadingSetting = (root) => {
  const found = settingsFilesIn(root)
    .map((file) => ({
      file,
      match: CODE_LOADING_SETTING.exec(readRegularFile(root, file) ?? ""),
    }))
    .find(({ match }) => match !== null);
  return found && { file: found.file, key: found.match[2] };
};

/**
 * Stops when a `.npmrc` sits at the root or in a package (it could carry or
 * override the token), when a `.pnpmfile.*` sits at the root, or when the
 * root `pnpm-workspace.yaml` or `package.json` sets `pnpmfile`,
 * `globalPnpmfile` or `configDependencies` (pnpm runs code from each while
 * the token's npmrc exists, and the sync copies those settings from the
 * source repository). Letter case does not matter, and a link counts as a file.
 *
 * @param {string} root repository root
 * @param {Map<string, string>} dirs every workspace package folder by name
 */
export const assertNoProjectConfig = (root, dirs) => {
  const [found] = configFilesIn(root, dirs);
  if (found !== undefined) {
    throw new Error(
      `A ${basename(found)} exists at ${relative(root, found)}; remove it first (publishing takes its token from NPM_TOKEN or ~/.npmrc, and nothing in the project may change auth or run code while the token exists).`,
    );
  }
  const setting = codeLoadingSetting(root);
  if (setting !== undefined) {
    throw new Error(
      `${relative(root, setting.file)} sets ${setting.key}; remove it first (pnpm would run code from the checkout while the token exists).`,
    );
  }
};

/** The two files of a package this tool reads, and rewrites for a publish. */
const PACKAGE_FILES = ["package.json", "README.md"];

/**
 * Stops when a package's `package.json` or `README.md`, or a folder above
 * them, is a symbolic link: the publish would read, and rewrite, whatever the
 * link points at. Asked before anything is installed, built or written.
 *
 * @param {string} root repository root
 * @param {Map<string, string>} dirs every workspace package folder by name
 */
export const assertNoLinkedPackageFiles = (root, dirs) => {
  [...dirs.values()]
    .flatMap((dir) => PACKAGE_FILES.map((name) => join(dir, name)))
    .forEach((file) => inspectPath(root, file));
};
