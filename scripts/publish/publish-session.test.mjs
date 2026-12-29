import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import {
  SESSION_PREFIX,
  removeStaleSessions,
  withSession,
  withTokenFile,
} from "./publish-session.mjs";
import { tempDir } from "./test-support.mjs";

const LIB = pathToFileURL(
  join(import.meta.dirname, "publish-session.mjs"),
).href;

/** A process id that no process has any more: a child that was run and ended. */
const deadPid = () => spawnSync(process.execPath, ["-e", ""]).pid;

test("removeStaleSessions removes the folders of runs that are gone, and only those", () => {
  const tmp = tempDir("session-tmp-");
  const dead = deadPid();
  mkdirSync(join(tmp, `${SESSION_PREFIX}${dead}-abc`));
  writeFileSync(join(tmp, `${SESSION_PREFIX}${dead}-abc`, "publish.npmrc"), "x");
  mkdirSync(join(tmp, `${SESSION_PREFIX}${dead}-token-def`));
  mkdirSync(join(tmp, `${SESSION_PREFIX}${process.pid}-live`));
  mkdirSync(join(tmp, `${SESSION_PREFIX}nopid`));
  mkdirSync(join(tmp, "other-folder"));
  writeFileSync(join(tmp, `${SESSION_PREFIX}${dead}-file`), "not a folder");
  symlinkSync(
    join(tmp, "other-folder"),
    join(tmp, `${SESSION_PREFIX}${dead}-link`),
  );
  assert.equal(removeStaleSessions(tmp), 2);
  assert.deepEqual(
    readdirSync(tmp).sort(),
    [
      "other-folder",
      `${SESSION_PREFIX}${dead}-file`,
      `${SESSION_PREFIX}${dead}-link`,
      `${SESSION_PREFIX}${process.pid}-live`,
      `${SESSION_PREFIX}nopid`,
    ].sort(),
  );
});

test("withSession gives an empty npm config and removes everything after a return", async () => {
  const tmp = tempDir("session-tmp-");
  let closed = 0;
  const seen = await withSession(
    { tmp, onClose: () => (closed += 1) },
    async (session) => {
      assert.equal(readFileSync(session.emptyConfig, "utf8"), "");
      assert.deepEqual(readdirSync(tmp), [basename(dirname(session.emptyConfig))]);
      return session.emptyConfig;
    },
  );
  assert.equal(existsSync(seen), false);
  assert.deepEqual(readdirSync(tmp), []);
  assert.equal(closed, 1);
});

test("withSession cleans up and rethrows when the work throws", async () => {
  const tmp = tempDir("session-tmp-");
  let closed = 0;
  await assert.rejects(
    withSession({ tmp, onClose: () => (closed += 1) }, async () => {
      throw new Error("boom");
    }),
    /boom/,
  );
  assert.deepEqual(readdirSync(tmp), []);
  assert.equal(closed, 1);
});

test("withTokenFile holds the token in a private file of its own folder only while the publish runs, also when it throws", () => {
  const tmp = tempDir("token-file-");
  const config = { tmp, host: "registry.example.test", token: "fake-token-1" };
  let seen;
  const result = withTokenFile(config, (file) => {
    seen = file;
    assert.equal(
      readFileSync(file, "utf8"),
      "//registry.example.test/:_authToken=fake-token-1\n",
    );
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.ok(basename(dirname(file)).startsWith(`${SESSION_PREFIX}${process.pid}-`));
    return "done";
  });
  assert.equal(result, "done");
  assert.equal(existsSync(seen), false);
  assert.deepEqual(readdirSync(tmp), []);
  assert.throws(
    () =>
      withTokenFile(config, (file) => {
        assert.equal(existsSync(file), true);
        throw new Error("publish failed");
      }),
    /publish failed/,
  );
  assert.deepEqual(readdirSync(tmp), []);
});

test("the token's folder is not the session's: a script that ran before the publish cannot know its path", async () => {
  const tmp = tempDir("session-tmp-");
  await withSession({ tmp }, async (session) => {
    const sessionDir = dirname(session.emptyConfig);
    withTokenFile({ tmp: session.tmp, host: "h.test", token: "t" }, (file) => {
      assert.notEqual(dirname(file), sessionDir);
      assert.deepEqual(readdirSync(sessionDir), ["empty.npmrc"]);
    });
  });
});

/** Starts a session in a child process that waits, and ends it with `signal`. */
const endWithSignal = async (signal) => {
  const tmp = tempDir("session-tmp-");
  const marks = tempDir("session-marks-");
  const ready = join(marks, "ready");
  const log = join(marks, "log");
  const script = join(marks, "child.mjs");
  writeFileSync(
    script,
    `import { appendFileSync, writeFileSync } from "node:fs";
import { withSession } from ${JSON.stringify(LIB)};
await withSession(
  { tmp: ${JSON.stringify(tmp)}, onClose: () => appendFileSync(${JSON.stringify(log)}, "closed\\n") },
  async () => {
    writeFileSync(${JSON.stringify(ready)}, "1");
    await new Promise((done) => setTimeout(done, 30000));
  },
);
`,
  );
  const child = spawn(process.execPath, [script], { stdio: "ignore" });
  const ended = new Promise((resolve) =>
    child.on("close", (code) => resolve(code)),
  );
  while (!existsSync(ready)) await new Promise((done) => setTimeout(done, 20));
  child.kill(signal);
  const code = await ended;
  return {
    code,
    left: readdirSync(tmp),
    closed: existsSync(log) ? readFileSync(log, "utf8") : "",
  };
};

for (const [signal, code] of [
  ["SIGINT", 130],
  ["SIGTERM", 143],
  ["SIGHUP", 129],
]) {
  test(`withSession removes its folder and closes once on ${signal}`, async () => {
    const result = await endWithSignal(signal);
    assert.equal(result.code, code);
    assert.deepEqual(result.left, []);
    assert.equal(result.closed, "closed\n");
  });
}
