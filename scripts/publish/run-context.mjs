import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { REQUEST_TIMEOUT_MS } from "./npm-registry.mjs";
import { NPMJS_REGISTRY, loadPublicPackages } from "./workspace-packages.mjs";

/**
 * The context one run passes from step to step: what it is publishing (read
 * from the checkout), the clock and the log, and the three ways it runs a
 * command. The tests give their own clock, folders and registry; the command
 * gives none of them, so a real run is npmjs and the real clock.
 */

const sleepFor = (ms) => new Promise((done) => setTimeout(done, ms));

/** The ways a run runs a command in the checkout: show output, capture it, or only git. */
const commandsIn = (root, stdio) => {
  const capture = (command, args) =>
    execFileSync(command, args, { cwd: root, encoding: "utf8" }).trim();
  return {
    run: (command, args, { env = process.env, cwd = root } = {}) =>
      execFileSync(command, args, { cwd, stdio, env }),
    output: (command, args, { env = process.env } = {}) =>
      execFileSync(command, args, {
        cwd: root,
        env,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }),
    capture,
    git: (args) => execFileSync("git", args, { cwd: root, stdio: "ignore" }),
    originMain: () => {
      let commit = "";
      try {
        commit = capture("git", ["rev-parse", "origin/main"]);
      } catch {
        // No origin/main: the check that compares with it reports the difference.
      }
      return commit;
    },
  };
};

/**
 * Builds a run's context.
 *
 * @param {{ batch: number, dryRun: boolean, pack?: true, stage?: true, tags?: true }} options from `parseArgs`
 * @param {object} io
 * @param {string} io.root the repository root
 * @param {(line: string) => void} [io.log]
 * @param {() => number} [io.now] milliseconds, as `Date.now`
 * @param {(ms: number) => Promise<void>} [io.sleep]
 * @param {"inherit" | "ignore"} [io.stdio] what child processes do with their output
 * @param {number} [io.requestTimeoutMs] how long to wait for one registry answer
 * @param {string} [io.tmp] where the temporary folder goes
 * @param {string} [io.registry] the one registry the run may use; npmjs unless a test gives its stub
 */
export const makeContext = (options, io) => {
  const { root, log = console.log, now = Date.now, sleep = sleepFor } = io;
  const { stdio = "inherit", requestTimeoutMs = REQUEST_TIMEOUT_MS } = io;
  const { names, dirs, manifests, registry } = loadPublicPackages(
    root,
    io.registry ?? NPMJS_REGISTRY,
  );
  const versionOf = (name) => manifests.get(name).version;
  return {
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
    tmp: io.tmp ?? tmpdir(),
    label: (name) => `${name}@${versionOf(name)}`,
    served: { timeoutMs: requestTimeoutMs, sleep, now, log },
    built: new Set(),
    ...commandsIn(root, stdio),
  };
};
