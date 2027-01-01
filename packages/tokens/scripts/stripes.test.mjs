/**
 * Tests for the default theme's toast stripes: the per-mode values, their
 * contrast against `inverse-surface`, and the cascade rule that keeps an app
 * sheet loaded after `tokens.scss` in control of them.
 *
 * Run with `pnpm --filter @behivetech/tokens test`.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { readSheet } from "./compareBrandToFigma.mjs";
import { contrast } from "./wcag.mjs";

const TOKENS = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "tokens.scss",
);

const BRAND = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "apps",
  "the-behive",
  "src",
  "app",
  "brand.scss",
);

/** WCAG 1.4.11: the least contrast a non-text graphic needs against what it sits on. */
const MIN_GRAPHIC_CONTRAST = 3;

const EXPECTED = {
  Light: {
    success: "#48bb78",
    warning: "#ed8936",
    error: "#ff5449",
  },
  Dark: {
    success: "#006d3c",
    warning: "#944b00",
    error: "#ba1a1a",
  },
};

describe("default theme toast stripes", () => {
  const sheet = readSheet(TOKENS);

  it("has the approved value per status and mode", () => {
    Object.entries(EXPECTED).forEach(([mode, stripes]) => {
      Object.entries(stripes).forEach(([status, hex]) => {
        assert.equal(sheet[mode][`--color-${status}-inverse`], hex, mode);
      });
    });
  });

  it("measures 3:1 or better against inverse-surface in both modes", () => {
    Object.keys(EXPECTED).forEach((mode) => {
      ["success", "warning", "error"].forEach((status) => {
        const ratio = contrast(
          sheet[mode][`--color-${status}-inverse`],
          sheet[mode]["--md-sys-color-inverse-surface"],
        );
        assert.ok(
          ratio >= MIN_GRAPHIC_CONTRAST,
          `${status} ${mode} is ${ratio.toFixed(2)}:1`,
        );
      });
    });
  });

  it("sets the -inverse tokens only in a plain :root, so a later app sheet wins", () => {
    const css = readFileSync(TOKENS, "utf8");
    const darkStart = css.indexOf("@media (prefers-color-scheme: dark)");
    const darkEnd = css.indexOf("// ---- Compatibility aliases");
    assert.ok(darkStart > 0 && darkEnd > darkStart);
    assert.doesNotMatch(
      css.slice(darkStart, darkEnd),
      /--color-(success|warning|error)-inverse/,
    );
  });

  it("leaves the status colors Badge reads unchanged in both modes", () => {
    ["Light", "Dark"].forEach((mode) => {
      assert.equal(sheet[mode]["--color-success"], "#48bb78", mode);
      assert.equal(sheet[mode]["--color-warning"], "#ed8936", mode);
    });
    assert.equal(sheet.Light["--md-sys-color-error-container"], "#ffdad6");
    assert.equal(sheet.Dark["--md-sys-color-error-container"], "#93000a");
  });
});

describe("the info stripe and the toast focus ring (inverse-primary)", () => {
  Object.entries({
    "tokens.scss": TOKENS,
    "the-behive brand.scss": BRAND,
  }).forEach(([name, path]) => {
    it(`reaches 3:1 against inverse-surface in Light and Dark in ${name}`, () => {
      const sheet = readSheet(path);
      ["Light", "Dark"].forEach((mode) => {
        const ratio = contrast(
          sheet[mode]["--md-sys-color-inverse-primary"],
          sheet[mode]["--md-sys-color-inverse-surface"],
        );
        assert.ok(
          ratio >= MIN_GRAPHIC_CONTRAST,
          `${mode} is ${ratio.toFixed(2)}:1`,
        );
      });
    });
  });
});

/** WCAG 2.2 AA: the least contrast text needs. */
const MIN_TEXT_CONTRAST = 4.5;

/** `#rrggbb` text of `hex` at `alpha` over `under`, as a Badge's tint shows on its surface. */
const over = (hex, alpha, under) =>
  `#${[1, 3, 5]
    .map((at) =>
      Math.round(
        Number.parseInt(hex.slice(at, at + 2), 16) * alpha +
          Number.parseInt(under.slice(at, at + 2), 16) * (1 - alpha),
      )
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

describe("status text (--color-success-text, --color-warning-text)", () => {
  const sheet = readSheet(TOKENS);
  const SURFACES = [
    "--md-sys-color-background",
    "--md-sys-color-surface",
    "--md-sys-color-surface-container-low",
    "--md-sys-color-surface-container",
    "--md-sys-color-surface-container-high",
    "--md-sys-color-surface-container-highest",
  ];
  const TINTS = { success: "#48bb78", warning: "#ed8936", info: "#4299e1" };

  it("has the chosen deep tone in Light and the vivid tone in Dark", () => {
    assert.equal(sheet.Light["--status-success-text"], "#006d3c");
    assert.equal(sheet.Light["--status-warning-text"], "#914a00");
    assert.equal(sheet.Dark["--status-success-text"], "#64c58d");
    assert.equal(sheet.Dark["--status-warning-text"], "#f09f5b");
    assert.equal(sheet.Light["--status-info-text"], "#005a96");
    assert.equal(sheet.Dark["--status-info-text"], "#9ecaff");
  });

  it("reads 4.5:1 or better on every surface and on a Badge's 15% tint, in both modes", () => {
    ["Light", "Dark"].forEach((mode) => {
      Object.entries(TINTS).forEach(([status, vivid]) => {
        const text = sheet[mode][`--status-${status}-text`];
        SURFACES.forEach((surface) => {
          const ratio = contrast(text, sheet[mode][surface]);
          assert.ok(
            ratio >= MIN_TEXT_CONTRAST,
            `${status} ${mode} on ${surface} is ${ratio.toFixed(2)}:1`,
          );
        });
        SURFACES.forEach((surface) => {
          const tint = over(vivid, 0.15, sheet[mode][surface]);
          const ratio = contrast(text, tint);
          assert.ok(
            ratio >= MIN_TEXT_CONTRAST,
            `${status} ${mode} on its tint over ${surface} is ${ratio.toFixed(2)}:1`,
          );
        });
      });
    });
  });

  it("aliases the per-mode helpers from the compat :root, so an app sheet can override them", () => {
    const css = readFileSync(TOKENS, "utf8");
    assert.match(css, /--color-success-text: var\(--status-success-text\);/);
    assert.match(css, /--color-warning-text: var\(--status-warning-text\);/);
    assert.match(css, /--color-info-text: var\(--status-info-text\);/);
    const darkStart = css.indexOf("@media (prefers-color-scheme: dark)");
    const darkEnd = css.indexOf("// ---- Compatibility aliases");
    assert.doesNotMatch(
      css.slice(darkStart, darkEnd),
      /--color-(success|warning)-text/,
    );
  });
});
