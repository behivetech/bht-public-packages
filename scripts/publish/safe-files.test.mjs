import assert from "node:assert/strict";
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { tempDir } from "./test-support.mjs";

const {
  entryKind,
  inspectPath,
  readJsonFile,
  readRegularFile,
  requireRegularFile,
  writeRegularFile,
} = await import("./safe-files.mjs");

/** A root with a real file, an outside file and links to both a file and a folder. */
const fixture = () => {
  const base = tempDir("publish-safe-");
  const root = join(base, "repo");
  const outside = join(base, "outside");
  mkdirSync(join(root, "real"), { recursive: true });
  mkdirSync(outside);
  writeFileSync(join(root, "real", "file.json"), '{"a":1}\n');
  writeFileSync(join(outside, "secret.txt"), "outside\n");
  symlinkSync(join(outside, "secret.txt"), join(root, "real", "linked.txt"));
  symlinkSync(outside, join(root, "linked-folder"));
  return { root, outside };
};

describe("safe-files", () => {
  it("reads a regular file, and says nothing for a missing one", () => {
    const { root } = fixture();
    assert.equal(
      readRegularFile(root, join(root, "real", "file.json")),
      '{"a":1}\n',
    );
    assert.equal(
      readRegularFile(root, join(root, "real", "none.txt")),
      undefined,
    );
    assert.deepEqual(readJsonFile(root, join(root, "real", "file.json")), {
      a: 1,
    });
    assert.throws(
      () => requireRegularFile(root, join(root, "real", "none.txt")),
      /is missing/,
    );
  });

  it("refuses a link as the file and a link as any folder above it, for reads and writes alike", () => {
    const { root, outside } = fixture();
    const linkedFile = join(root, "real", "linked.txt");
    const underLink = join(root, "linked-folder", "secret.txt");
    for (const path of [linkedFile, underLink]) {
      assert.throws(() => readRegularFile(root, path), /symbolic link/);
      assert.throws(
        () => writeRegularFile(root, path, "changed"),
        /symbolic link/,
      );
      assert.throws(() => inspectPath(root, path), /symbolic link/);
    }
    assert.equal(
      readFileSync(join(outside, "secret.txt"), "utf8"),
      "outside\n",
    );
  });

  it("refuses what is not a regular file, and a path outside the root", () => {
    const { root, outside } = fixture();
    assert.throws(
      () => readRegularFile(root, join(root, "real")),
      /not a regular file/,
    );
    assert.throws(
      () => readRegularFile(root, join(outside, "secret.txt")),
      /outside the repository/,
    );
  });

  it("writes to a regular file or a new file inside the root", () => {
    const { root } = fixture();
    writeRegularFile(root, join(root, "real", "file.json"), "{}\n");
    writeRegularFile(root, join(root, "real", "new.txt"), "new\n");
    assert.equal(readFileSync(join(root, "real", "file.json"), "utf8"), "{}\n");
    assert.equal(readFileSync(join(root, "real", "new.txt"), "utf8"), "new\n");
  });

  it("entryKind tells a link from what it points at, without following it", () => {
    const { root } = fixture();
    assert.equal(entryKind(join(root, "real", "linked.txt")), "link");
    assert.equal(entryKind(join(root, "linked-folder")), "link");
    assert.equal(entryKind(join(root, "real")), "directory");
    assert.equal(entryKind(join(root, "real", "none.txt")), "missing");
  });
});
