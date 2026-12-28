import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

// Guards on the branch itself: what must never come back into the publish scripts, and the size the code is held to.

const HERE = import.meta.dirname;
const ROOT = join(HERE, "..", "..");
const THIS_FILE = import.meta.filename;
const MAX_FILE_LINES = 300;

/** Every file of the scripts folder and the README, as `[path, text]`, but not this file (it names what it looks for). */
const owned = () =>
  [
    ...readdirSync(HERE, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name)),
    join(ROOT, "README.md"),
  ]
    .filter((path) => path !== THIS_FILE)
    .map((path) => [path, readFileSync(path, "utf8")]);

describe("what the publish scripts carry", () => {
  it("never mention the tool this pipeline replaced", () => {
    const old = new RegExp(["change", "sets?"].join(""), "i");
    const hits = owned().filter(([, text]) => old.test(text));
    assert.deepEqual(
      hits.map(([path]) => path),
      [],
    );
  });

  it("never point at a file that is not there", () => {
    const wrong = ["scripts/lib/", "publish-scope"].join("");
    const hits = owned().filter(([, text]) => text.includes(wrong));
    assert.deepEqual(
      hits.map(([path]) => path),
      [],
    );
  });

  it("keep every file within the line limit", () => {
    const long = owned()
      .filter(([path]) => path.endsWith(".mjs"))
      .map(([path, text]) => [path, text.split("\n").length - 1])
      .filter(([, lines]) => lines > MAX_FILE_LINES);
    assert.deepEqual(long, []);
  });
});
