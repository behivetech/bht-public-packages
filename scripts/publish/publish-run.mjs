import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { acceptedFromGit, laterOf } from "./accepted-versions.mjs";
import {
  REQUEST_TIMEOUT_MS,
  inspectPackages,
  loadPublicPackages,
  waitUntilServed,
} from "./npm-registry.mjs";
import {
  assertNoUnknown,
  buildClosure,
  describePlan,
  formatDuration,
  installDependencies,
  orderByDependencies,
  planBatches,
  waitSeconds,
} from "./publish-batches.mjs";
import {
  createTags,
  gitTags,
  npmrcToken,
  runRecord,
  tagsToCreate,
  takeToken,
} from "./publish-local.mjs";
import {
  RESTORE_COMMAND,
  hasPreparedState,
  prepareForPublish,
  restorePrepared,
} from "./prepare-publish.mjs";
import {
  removeStaleSessions,
  withSession,
  withTokenFile,
} from "./publish-session.mjs";
import { readRecordFile, writeRecordFile } from "./record-file.mjs";

/**
 * One `pnpm publish:updated` run: publishes every public package version npmjs
 * does not have yet, a batch at a time (rules in `publish-batches.mjs` and in
 * README.md, "Publishing"). `publish-updated.mjs` calls it; the tests call it
 * with their own clock and folders.
 */

const RECORD_FILE = join(".publish", "publish-record.json");
const sleepFor = (ms) => new Promise((done) => setTimeout(done, ms));
const trimSlashes = (url) => url.replace(/\/+$/, "");

/** The environment for a child, with npm's user config pointed at one file. */
const configEnv = (file) => {
  const env = { ...process.env };
  Object.keys(env)
    .filter((key) => key.toLowerCase() === "npm_config_userconfig")
    .forEach((key) => delete env[key]);
  return { ...env, npm_config_userconfig: file };
};

/** Stops (or, on a dry run, warns) about everything that makes this checkout the wrong place to publish from. */
const assertCheckout = (ctx) => {
  const { options, log, root } = ctx;
  const problems = [];
  if (hasPreparedState(root)) {
    problems.push(
      `An earlier run was cut off and left package files rewritten; put them back with: ${RESTORE_COMMAND}`,
    );
  } else {
    let fetched = true;
    try {
      ctx.git(["fetch", "--quiet", "--tags", "origin", "main"]);
    } catch {
      fetched = false;
      problems.push("origin/main could not be fetched; check the connection.");
    }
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
  if (problems.length === 0) return;
  if (!options.dryRun) throw new Error(problems.join(" "));
  problems.forEach((problem) => log(`Dry run, warning: ${problem}`));
};

/** Stops when a `.npmrc` sits at the root or in a package: it could carry or override the token. */
const assertNoProjectNpmrc = (root, dirs) => {
  const found = [root, ...dirs.values()]
    .map((dir) => join(dir, ".npmrc"))
    .find((file) => existsSync(file));
  if (found !== undefined) {
    throw new Error(
      `A .npmrc exists at ${found.slice(root.length + 1)}; remove it first (publishing takes its token from NPM_TOKEN or ~/.npmrc).`,
    );
  }
};

/** One registry round: what to publish (dependencies first), which are new, which are out, and the newest publish. */
const survey = async (ctx) => {
  const { registry, names, versionOf, manifests } = ctx;
  const { unpublished, missing, published, unknown, newestPublishMs } =
    await inspectPackages(registry, names, versionOf, ctx.requestTimeoutMs);
  assertNoUnknown(unknown);
  try {
    ctx.git(["fetch", "--quiet", "--tags", "origin", "main"]);
  } catch (error) {
    if (!ctx.options.dryRun) throw error;
  }
  const held = acceptedFromGit(ctx.root, unpublished, versionOf, ctx.now());
  const fresh = held.accepted.filter((name) => !ctx.reported.has(name));
  if (fresh.length > 0) {
    fresh.forEach((name) => ctx.reported.add(name));
    ctx.log(
      `Held back, because a tag under an hour old says npm accepted them and npm does not list them yet: ${fresh.map(ctx.label).join(", ")}.`,
    );
  }
  return {
    ordered: orderByDependencies(held.pending, (name) =>
      installDependencies(manifests.get(name)),
    ),
    missing: new Set(missing),
    published: new Set(published),
    newestPublishMs: laterOf(newestPublishMs, held.newestAcceptedMs),
  };
};

/** The npmjs token: NPM_TOKEN (taken at the start), else the `//registry.npmjs.org/:_authToken` line of ~/.npmrc. */
const findToken = (envToken, registry) => {
  if (envToken) return envToken;
  const userNpmrc = join(homedir(), ".npmrc");
  if (!existsSync(userNpmrc)) return undefined;
  return npmrcToken(readFileSync(userNpmrc, "utf8"), new URL(registry).host);
};

/** Installs from the lockfile and builds only the packages to publish and what they need, from a clean `dist/`. */
const installAndBuild = (ctx, ordered, emptyConfig) => {
  const env = configEnv(emptyConfig);
  ctx.run("pnpm", ["install", "--frozen-lockfile"], { env });
  buildClosure(ordered, ctx.manifests).forEach((name) =>
    rmSync(join(ctx.dirs.get(name), "dist"), { recursive: true, force: true }),
  );
  ctx.run(
    "pnpm",
    [
      "-r",
      ...ordered.flatMap((name) => ["--filter", `${name}...`]),
      "run",
      "build",
    ],
    { env },
  );
};

/** Publishes one package: its files are rewritten for the publish, the token exists only while pnpm runs, both are gone after. */
const publishOne = (ctx, session, token, name) => {
  ctx.log(`Publishing ${ctx.label(name)}.`);
  prepareForPublish(ctx.root, [name]);
  try {
    withTokenFile(
      {
        file: session.tokenConfig,
        host: new URL(ctx.registry).host,
        token,
      },
      () =>
        ctx.run(
          "pnpm",
          [
            "publish",
            "--no-git-checks",
            "--access",
            "public",
            "--registry",
            `${trimSlashes(ctx.registry)}/`,
          ],
          { env: configEnv(session.tokenConfig), cwd: ctx.dirs.get(name) },
        ),
    );
  } finally {
    restorePrepared(ctx.root);
  }
};

/** Publishes, batch after batch, until the registry has everything. The registry is asked again before each batch. */
const publishBatches = async (ctx, session, token, head) => {
  const record = (entry) => {
    const file = join(ctx.root, RECORD_FILE);
    const next = runRecord(
      readRecordFile(file),
      head,
      entry,
      new Set(ctx.names),
    );
    writeRecordFile(file, next);
    return next;
  };
  // The registry's newest publish can lag behind its cache; this run's own last publish counts too.
  let lastPublishMs = null;
  let state = await survey(ctx);
  while (state.ordered.length > 0) {
    const newest =
      Math.max(state.newestPublishMs ?? 0, lastPublishMs ?? 0) || null;
    const wait = waitSeconds(newest, ctx.now());
    if (wait > 0) {
      const at = new Date(ctx.now() + wait * 1000).toLocaleTimeString();
      ctx.log(
        `${state.ordered.length} left. Next batch starts at ${at} (in ${formatDuration(wait)}).`,
      );
      await ctx.sleep(wait * 1000);
      state = await survey(ctx);
      continue;
    }
    // Published by an earlier, cut-off run but not served yet: wait for it
    // (npm refuses a second publish of a version), then ask again.
    const recorded = new Set(record({}).published);
    const unserved = state.ordered.filter((name) => recorded.has(name));
    if (unserved.length > 0) {
      for (const name of unserved) {
        ctx.log(`Waiting for npm to serve ${ctx.label(name)}.`);
        await waitUntilServed(
          ctx.registry,
          name,
          ctx.versionOf(name),
          ctx.served,
        );
      }
      state = await survey(ctx);
      continue;
    }
    for (const name of state.ordered.slice(0, ctx.options.batch)) {
      publishOne(ctx, session, token, name);
      lastPublishMs = ctx.now();
      record({ published: [name] });
      await waitUntilServed(
        ctx.registry,
        name,
        ctx.versionOf(name),
        ctx.served,
      );
    }
    state = await survey(ctx);
  }
};

/** The dry run's closing lines: the tags a real run would create. */
const describeDryRun = (ctx, first, head) => {
  const recorded = runRecord(
    readRecordFile(join(ctx.root, RECORD_FILE)),
    head,
    { published: first.ordered },
    new Set(ctx.names),
  );
  const tags = tagsToCreate(
    recorded.published.map((name) => ({ name, version: ctx.versionOf(name) })),
    new Set([...first.published, ...first.ordered]),
    gitTags(ctx.capture),
  );
  const shown = tags.slice(0, 5).join(", ");
  ctx.log(
    `Tags it would create afterwards: ${tags.length}${tags.length > 0 ? ` (${shown}${tags.length > 5 ? ", ..." : ""})` : ""}.`,
  );
  ctx.log("Dry run: nothing published, nothing tagged.");
};

/**
 * Runs one publish. Throws an Error whose message is the one line to show.
 *
 * @param {{ batch: number, dryRun: boolean }} options from `parseArgs`
 * @param {object} io
 * @param {string} io.root the repository root
 * @param {(line: string) => void} [io.log]
 * @param {() => number} [io.now] milliseconds, as `Date.now`
 * @param {(ms: number) => Promise<void>} [io.sleep]
 * @param {"inherit" | "ignore"} [io.stdio] what child processes do with their output
 * @param {number} [io.requestTimeoutMs] how long to wait for one registry answer
 * @param {string} [io.tmp] where the temporary folder goes
 */
export const runPublish = async (options, io) => {
  const token = takeToken();
  const { root, log = console.log, now = Date.now, sleep = sleepFor } = io;
  const { stdio = "inherit", requestTimeoutMs = REQUEST_TIMEOUT_MS } = io;
  const tmp = io.tmp ?? tmpdir();
  const { registry, names, dirs, manifests } = loadPublicPackages(root);
  assertNoProjectNpmrc(root, dirs);
  removeStaleSessions(tmp);
  const versionOf = (name) => manifests.get(name).version;
  const ctx = {
    root,
    options,
    log,
    now,
    sleep,
    registry,
    names,
    dirs,
    manifests,
    versionOf,
    requestTimeoutMs,
    reported: new Set(),
    label: (name) => `${name}@${versionOf(name)}`,
    served: { timeoutMs: requestTimeoutMs, sleep, now, log },
    run: (command, args, { env = process.env, cwd = root } = {}) =>
      execFileSync(command, args, { cwd, stdio, env }),
    capture: (command, args) =>
      execFileSync(command, args, { cwd: root, encoding: "utf8" }).trim(),
    git: (args) => execFileSync("git", args, { cwd: root, stdio: "ignore" }),
    originMain: () => {
      try {
        return ctx.capture("git", ["rev-parse", "origin/main"]);
      } catch {
        return "";
      }
    },
  };
  assertCheckout(ctx);
  const head = ctx.capture("git", ["rev-parse", "HEAD"]);
  const first = await survey(ctx);
  const plan = planBatches(
    first.ordered,
    options.batch,
    first.newestPublishMs,
    now(),
  );
  describePlan(plan, {
    size: options.batch,
    versionOf,
    isNew: (name) => first.missing.has(name),
  }).forEach((line) => log(line));
  if (options.dryRun) {
    describeDryRun(ctx, first, head);
    return;
  }
  if (first.ordered.length > 0) {
    const found = findToken(token, registry);
    if (!found) {
      throw new Error(
        "No npmjs token: set NPM_TOKEN, or run `npm login` so ~/.npmrc holds one.",
      );
    }
    await withSession(
      { tmp, onClose: () => restorePrepared(root) },
      async (session) => {
        installAndBuild(ctx, first.ordered, session.emptyConfig);
        await publishBatches(ctx, session, found, head);
      },
    );
  }
  const final = await survey(ctx);
  if (final.ordered.length > 0) {
    throw new Error(
      `Still not on npm: ${final.ordered.map(ctx.label).join(", ")}. Run the command again; it skips what is out.`,
    );
  }
  const done = runRecord(
    readRecordFile(join(root, RECORD_FILE)),
    head,
    {},
    new Set(names),
  );
  createTags(
    tagsToCreate(
      done.published.map((name) => ({ name, version: versionOf(name) })),
      final.published,
      gitTags(ctx.capture),
    ),
    (command, args) => ctx.run(command, args),
    log,
  );
  log(
    first.ordered.length === 0
      ? "Done: nothing was left to publish."
      : "Done: every version is on npm.",
  );
};
