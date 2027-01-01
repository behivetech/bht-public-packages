/**
 * Tests for the default theme's glow tokens: transparent in Light, a visible
 * violet in Dark.
 *
 * Run with `pnpm --filter @behivetech/tokens test`.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const TOKENS = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "tokens.scss",
);

describe("default theme glow tokens", () => {
  const css = readFileSync(TOKENS, "utf8");
  const declarations = [...css.matchAll(/--brand-glow-violet:\s*([^;]+);/g)];

  it("is transparent in Light", () => {
    assert.equal(declarations[0][1], "transparent");
  });

  it("is a violet in both Dark selectors", () => {
    assert.equal(declarations.length, 3);
    declarations.slice(1).forEach(([, value]) => {
      assert.equal(value, "#bc13fe8c");
    });
  });
});
