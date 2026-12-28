import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { tempDir } from "./test-support.mjs";

const { LOCK_FILE, acquireLock } = await import("./run-lock.mjs");
// A process id no running process has: far above the range the system hands out.
const NO_SUCH_PID = 2_147_483_000;

describe("acquireLock", () => {
  it("is exclusive while held, and the folder goes with the lock when it is empty", () => {
    const root = tempDir("publish-lock-");
    const release = acquireLock(root);
    assert.equal(
      readFileSync(join(root, LOCK_FILE), "utf8").trim(),
      String(process.pid),
    );
    assert.throws(() => acquireLock(root), /Another publish run holds/);
    release();
    assert.equal(existsSync(join(root, ".publish")), false);
    release();
    acquireLock(root)();
  });

  it("is taken over when the process that held it is gone", () => {
    const root = tempDir("publish-lock-");
    mkdirSync(join(root, ".publish"));
    writeFileSync(join(root, LOCK_FILE), `${NO_SUCH_PID}\n`);
    const release = acquireLock(root);
    assert.equal(
      readFileSync(join(root, LOCK_FILE), "utf8").trim(),
      String(process.pid),
    );
    assert.deepEqual(readdirSync(join(root, ".publish")), ["lock"]);
    release();
  });

  it("is never taken over from a lock that names no process", () => {
    const root = tempDir("publish-lock-");
    mkdirSync(join(root, ".publish"));
    writeFileSync(join(root, LOCK_FILE), "not a pid\n");
    assert.throws(() => acquireLock(root), /Another publish run holds/);
  });

  it("keeps the folder when it holds other run files", () => {
    const root = tempDir("publish-lock-");
    const release = acquireLock(root);
    writeFileSync(join(root, ".publish", "publish-record.json"), "{}\n");
    release();
    assert.equal(
      existsSync(join(root, ".publish", "publish-record.json")),
      true,
    );
    assert.equal(existsSync(join(root, LOCK_FILE)), false);
  });
});
