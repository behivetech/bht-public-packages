import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readRecordFile, writeRecordFile } from "./record-file.mjs";

test("writeRecordFile writes atomically into a new owner-only folder and reads back", () => {
  const base = mkdtempSync(join(tmpdir(), "record-test-"));
  try {
    const file = join(base, ".publish", "record.json");
    assert.equal(readRecordFile(file), undefined);
    writeRecordFile(file, { head: "abc", published: ["@a/x"] });
    writeRecordFile(file, { head: "abc", published: ["@a/x", "@a/y"] });
    assert.deepEqual(readRecordFile(file), {
      head: "abc",
      published: ["@a/x", "@a/y"],
    });
    // No temporary file is left beside it.
    assert.deepEqual(readdirSync(join(base, ".publish")), ["record.json"]);
    writeFileSync(file, "not json");
    assert.equal(readRecordFile(file), undefined);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("the record file refuses a symbolic link, as the file or as its folder", () => {
  const base = mkdtempSync(join(tmpdir(), "record-test-"));
  try {
    const target = join(base, "elsewhere.json");
    writeFileSync(target, "{}");
    const dir = join(base, ".publish");
    mkdirSync(dir);
    const file = join(dir, "record.json");
    symlinkSync(target, file);
    assert.throws(() => writeRecordFile(file, { head: "x" }), /symbolic link/);
    assert.throws(() => readRecordFile(file), /symbolic link/);
    assert.equal(readFileSync(target, "utf8"), "{}");

    const realDir = join(base, "real");
    mkdirSync(realDir);
    const linkedDir = join(base, "linked");
    symlinkSync(realDir, linkedDir);
    assert.throws(
      () => writeRecordFile(join(linkedDir, "record.json"), {}),
      /symbolic link/,
    );
    assert.deepEqual(readdirSync(realDir), []);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
