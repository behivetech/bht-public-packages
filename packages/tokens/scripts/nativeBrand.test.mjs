/**
 * Tests for the overwrite guard of `BRAND_NATIVE_OUT`: only a file the generator wrote is replaced.
 *
 * Run with `pnpm --filter @behivetech/tokens test`.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { assertNativeOutWritable, nativeBrandJson } from "./nativeBrand.mjs";

const dir = mkdtempSync(join(tmpdir(), "native-brand-"));
let counter = 0;

after(() => rmSync(dir, { recursive: true, force: true }));

/** A `.json` file with this text, in the scratch folder. */
const jsonFile = (text) => {
  counter += 1;
  const path = join(dir, `out-${counter}.json`);

  writeFileSync(path, text);

  return path;
};

describe("the overwrite guard of BRAND_NATIVE_OUT", () => {
  it("overwrites a table the generator wrote earlier", () => {
    assert.doesNotThrow(() =>
      assertNativeOutWritable(jsonFile(nativeBrandJson())),
    );
  });

  it("refuses a .json file with a colors object that is not a brand table", () => {
    [
      '{ "colors": { "primary": "#ffffff" } }',
      '{ "brand": "behive", "colors": { "light": {} } }',
      '{ "brand": "behive", "colors": { "light": [], "dark": {} } }',
      '{ "brand": 7, "colors": { "light": {}, "dark": {} } }',
      '{ "brand": null, "colors": { "light": {}, "dark": {} }, "name": "pkg", "version": "1.0.0" }',
      '{ "brand": null, "colors": { "light": {}, "dark": {}, "extra": {} } }',
    ].forEach((text) => {
      assert.throws(
        () => assertNativeOutWritable(jsonFile(text)),
        /is not a file this generator wrote/,
      );
    });
  });

  it("refuses a .json file that is not JSON", () => {
    assert.throws(
      () => assertNativeOutWritable(jsonFile("{ nope")),
      /is not a file this generator wrote/,
    );
  });
});
