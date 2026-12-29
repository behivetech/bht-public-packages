import assert from "node:assert/strict";
import {
  LONG_AGO,
  TOKEN,
  importFromWorkspace,
  packageName,
  scenario,
  withProcessEnv,
} from "./test-support.mjs";

/** What the pack, stage and tag tests share: a scenario, a clock that sleeps instantly (the real waits are 620 s long) and a way to run the command in this process. */

export const CORE = packageName({ name: "core" });
export const BUTTON = packageName({ name: "button" });
export const CARD = packageName({ name: "card" });
export const CHAIN = [
  { name: "button", version: "1.1.0", dependencies: [CORE] },
  { name: "card", version: "2.0.0", dependencies: [BUTTON] },
  { name: "core", version: "1.0.0" },
];
export const PUBLISHED = {
  [BUTTON]: { "1.0.0": LONG_AGO },
  [CARD]: { "1.9.0": LONG_AGO },
};
export const STAGE = { batch: 9, dryRun: false, stage: true };
export const PACK = { batch: 9, dryRun: false, pack: true };

const open = [];

/** A scenario with the publish run's module loaded from its own workspace; `closeAll` closes every one. */
export const make = async (options) => {
  const s = await scenario(options);
  open.push(s);
  s.lib = await importFromWorkspace(s.ws, "publish-run.mjs");
  return s;
};
export const closeAll = () => Promise.all(open.map((s) => s.close()));

/** A clock that moves forward by what it is asked to sleep, and notes how many versions were staged at each sleep. */
export const virtualClock = (s) => {
  let offset = 0;
  const sleeps = [];
  return {
    sleeps,
    now: () => Date.now() + offset,
    sleep: async (ms) => {
      sleeps.push({ ms, stagedBefore: s.stub.readStaged().length });
      offset += ms;
    },
  };
};

/** Runs the command in this process; `extra.env` changes the environment (an `undefined` value removes a variable). */
export const run = (s, clock, options = STAGE, extra = {}) => {
  const lines = [];
  const { STUB_FAIL_PUBLISH, ...env } = {
    ...s.env,
    NPM_TOKEN: TOKEN,
    ...extra.env,
  };
  return withProcessEnv({ ...env, STUB_FAIL_PUBLISH }, async () => {
    try {
      await s.lib.runPublish(options, {
        root: s.ws.root,
        log: (line) => lines.push(line),
        stdio: "ignore",
        tmp: s.tmp,
        now: clock.now,
        sleep: clock.sleep,
        registry: s.registry.url,
      });
      return { lines };
    } catch (error) {
      return { lines, error };
    }
  });
};

/** Packs what npmjs lacks, with no token in the environment, as the build job does. */
export const pack = async (s, clock) => {
  const result = await run(s, clock, PACK, { env: { NPM_TOKEN: undefined } });
  assert.equal(result.error, undefined);
  return result;
};

/** The calls the pnpm stub saw whose first arguments are these words. */
export const calls = (s, ...words) =>
  s.stub
    .readCalls()
    .filter((call) => words.every((word, index) => call.args[index] === word));

/** Fails when the token is in a log line or in any call's arguments or environment. */
export const noToken = (s, lines) => {
  assert.equal(lines.join("\n").includes(TOKEN), false);
  s.stub.readCalls().forEach((call) => {
    assert.equal(JSON.stringify(call.args).includes(TOKEN), false);
    assert.equal(JSON.stringify(call.env).includes(TOKEN), false);
  });
};
