import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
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

test("removeStaleSessions removes the folders a killed run left, and only those", () => {
  const tmp = tempDir("session-tmp-");
  mkdirSync(join(tmp, `${SESSION_PREFIX}abc`));
  writeFileSync(join(tmp, `${SESSION_PREFIX}abc`, "publish.npmrc"), "x");
  mkdirSync(join(tmp, `${SESSION_PREFIX}def`));
  mkdirSync(join(tmp, "other-folder"));
  writeFileSync(join(tmp, `${SESSION_PREFIX}file`), "not a folder");
  const target = join(tmp, "other-folder");
  symlinkSync(target, join(tmp, `${SESSION_PREFIX}link`));
  assert.equal(removeStaleSessions(tmp), 2);
  assert.deepEqual(
    readdirSync(tmp).sort(),
    ["other-folder", `${SESSION_PREFIX}file`, `${SESSION_PREFIX}link`].sort(),
  );
});

test("withSession gives an empty npm config and removes everything after a return", async () => {
  const tmp = tempDir("session-tmp-");
  let closed = 0;
  const seen = await withSession(
    { tmp, onClose: () => (closed += 1) },
    async (session) => {
      assert.equal(readFileSync(session.emptyConfig, "utf8"), "");
      assert.equal(existsSync(session.tokenConfig), false);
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

test("withTokenFile holds the token in a private file only while the publish runs, also when it throws", () => {
  const dir = tempDir("token-file-");
  const file = join(dir, "publish.npmrc");
  const config = { file, host: "registry.example.test", token: "fake-token-1" };
  const result = withTokenFile(config, () => {
    assert.equal(
      readFileSync(file, "utf8"),
      "//registry.example.test/:_authToken=fake-token-1\n",
    );
    assert.equal(statSync(file).mode & 0o777, 0o600);
    return "done";
  });
  assert.equal(result, "done");
  assert.equal(existsSync(file), false);
  assert.throws(
    () =>
      withTokenFile(config, () => {
        assert.equal(existsSync(file), true);
        throw new Error("publish failed");
      }),
    /publish failed/,
  );
  assert.equal(existsSync(file), false);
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
