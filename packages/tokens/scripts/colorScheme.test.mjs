/**
 * The `color-scheme` each generated sheet declares, so the browser draws its own
 * scrollbars, form controls and canvas in the scheme the sheet's colors are in:
 * `light dark` on the base scope (it follows the OS), `dark` wherever the dark
 * colors apply (the OS asks for dark, or the page forces it) and `light dark` again
 * when the page forces light (a light-only root is repainted dark by Chrome's
 * automatic dark mode). Every run writes into a temp directory, never into a tracked
 * file; `generateTokens.test.mjs` proves the committed sheets are not stale.
 *
 * Run with `pnpm --filter @behivetech/tokens test`.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const PACKAGE = join(SCRIPTS, "..");
const GENERATOR = join(SCRIPTS, "generateTokens.mjs");
const WORKDIR = mkdtempSync(join(tmpdir(), "tokens-scheme-test-"));

after(() => rmSync(WORKDIR, { recursive: true, force: true }));

/** The environment without any BRAND_* or INIT_CWD left over from the shell that runs the tests. */
const cleanEnv = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.startsWith("BRAND_") && key !== "INIT_CWD",
    ),
  );

/** Runs the generator with `options` and returns the sheet it wrote. */
const generate = (name, options = {}) => {
  const out = join(WORKDIR, name);
  const result = spawnSync(process.execPath, ["--import", "tsx", GENERATOR], {
    cwd: PACKAGE,
    env: { ...cleanEnv(), ...options, BRAND_OUT: out },
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  return readFileSync(out, "utf8");
};

/**
 * The `color-scheme` the rule opened by `selector` declares directly (not in a
 * nested rule), or `undefined` when the rule or the declaration is missing.
 */
const schemeOf = (sheet, selector) => {
  const start = sheet.indexOf(`${selector} {`);
  const body =
    start === -1 ? "" : sheet.slice(start, sheet.indexOf("}", start));
  return body.match(/^\s*color-scheme: ([\w ]+);/m)?.[1];
};

/** The selectors of a sheet scoped to `:root`, or to `data-brand` when `brandId` is set. */
const selectorsFor = (brandId) =>
  brandId
    ? {
        base: `[data-brand="${brandId}"]`,
        osDark: `  :root:not([data-theme="light"]) [data-brand="${brandId}"]`,
        forcedDark: `:root[data-theme="dark"] [data-brand="${brandId}"]`,
        forcedLight: `:root[data-theme="light"] [data-brand="${brandId}"]`,
      }
    : {
        base: ":root",
        osDark: '  :root:not([data-theme="light"])',
        forcedDark: ':root[data-theme="dark"]',
        forcedLight: ':root[data-theme="light"]',
      };

const SHEETS = [
  ["the full token sheet", {}, null],
  [
    "a colors-only sheet",
    { BRAND_COLORS_ONLY: "1", BRAND_SOURCE: "#0B6E75" },
    null,
  ],
  [
    "a colors-only sheet scoped to a brand",
    { BRAND_COLORS_ONLY: "1", BRAND_SOURCE: "#0B6E75", BRAND_ID: "owlvana" },
    "owlvana",
  ],
];

SHEETS.forEach(([label, options, brandId]) => {
  describe(label, () => {
    const sheet = generate(`${label.replaceAll(" ", "-")}.scss`, options);
    const selectors = selectorsFor(brandId);

    it("follows the OS on its base scope", () => {
      assert.equal(schemeOf(sheet, selectors.base), "light dark");
    });

    it("declares dark where the OS asks for the dark colors", () => {
      const media = sheet.slice(
        sheet.indexOf("@media (prefers-color-scheme: dark) {"),
      );
      assert.equal(schemeOf(media, selectors.osDark), "dark");
    });

    it("declares dark where the page forces the dark colors", () => {
      assert.equal(schemeOf(sheet, selectors.forcedDark), "dark");
    });

    it("declares light dark where the page forces light, so automatic dark mode leaves it light", () => {
      assert.equal(schemeOf(sheet, selectors.forcedLight), "light dark");
    });

    it("pins a scheme only in the dark blocks", () => {
      const pinned = sheet
        .split("\n")
        .filter((line) =>
          /^\s*color-scheme: (only light|light|dark);/.test(line),
        );
      // One per dark block (OS and forced), nothing more: no light-only scheme anywhere.
      assert.equal(pinned.length, 2);
    });
  });
});
