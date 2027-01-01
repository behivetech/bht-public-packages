/**
 * The cascade guarantee, tested in a real browser: `tokens.scss` followed by an
 * app sheet (the-behive's `brand.scss`) must leave the app's toast stripes
 * alone in every mode and selector, and `tokens.scss` alone must resolve to the
 * approved default-theme stripes. Reading the source text cannot prove this
 * (specificity and load order are the point), so this launches Chromium.
 *
 * Chromium comes from `playwright` or from `@playwright/test` in `apps/docs`.
 * When neither resolves or the browser cannot launch, the suite is skipped with
 * the reason, not failed. CI installs the browser for `apps/docs`'s
 * `@playwright/test` before the tests run, so there it does run.
 *
 * Run with `pnpm --filter @behivetech/tokens test:cascade` (its own turbo task, so a token edit that cannot change the cascade launches no browser).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const PACKAGE = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ROOT = join(PACKAGE, "..", "..");
const TOKENS = join(PACKAGE, "tokens.scss");
const BRAND = join(ROOT, "apps", "the-behive", "src", "app", "brand.scss");
const RAINBOW = join(
  ROOT,
  "apps",
  "rainbow-portal",
  "src",
  "app",
  "brand.scss",
);

/** The sheet as plain CSS: SCSS line comments are the only non-CSS in these generated files. */
const css = (path) => readFileSync(path, "utf8").replace(/\/\/.*$/gm, "");

/** Playwright's `chromium` from wherever it resolves, or `undefined`. */
const findChromium = () => {
  const origins = [import.meta.url, join(ROOT, "apps", "docs", "package.json")];
  return ["playwright", "@playwright/test"]
    .flatMap((name) => origins.map((origin) => [name, origin]))
    .map(([name, origin]) => {
      try {
        return createRequire(origin)(name).chromium;
      } catch {
        return undefined;
      }
    })
    .find(Boolean);
};

/** The four ways a page can end up in a mode: `[label, colorScheme, data-theme]`. */
const SCENARIOS = [
  ["Light", "light", null],
  ["prefers-color-scheme: dark", "dark", null],
  ['data-theme="dark" under a light OS', "light", "dark"],
  ['data-theme="light" under a dark OS', "dark", "light"],
];

/**
 * Opens a page in a scenario with `sheets` loaded and returns what `read` (run in
 * the page, with the root element's computed style) gives back.
 */
const resolveIn = async (browser, sheets, [, scheme, theme], read) => {
  const page = await browser.newPage({ colorScheme: scheme });
  await page.setContent(
    `<!doctype html><html${theme ? ` data-theme="${theme}"` : ""}><head>${sheets
      .map((sheet) => `<style>${sheet}</style>`)
      .join("")}</head><body></body></html>`,
  );
  const value = await page.evaluate(read);
  await page.close();
  return value;
};

/** Resolved `--color-*-inverse` values for a scenario, trimmed and lower-cased. */
const stripesIn = (browser, sheets, scenario) =>
  resolveIn(browser, sheets, scenario, () =>
    ["success", "warning", "error"].map((name) =>
      globalThis
        .getComputedStyle(globalThis.document.documentElement)
        .getPropertyValue(`--color-${name}-inverse`)
        .trim()
        .toLowerCase(),
    ),
  );

/** The root element's computed `color-scheme` in a scenario. */
const colorSchemeIn = (browser, sheets, scenario) =>
  resolveIn(
    browser,
    sheets,
    scenario,
    () =>
      globalThis.getComputedStyle(globalThis.document.documentElement)
        .colorScheme,
  );

/** A launched browser, or the reason there is none. */
const launch = async (chromium) =>
  chromium
    ? chromium.launch().then(
        (browser) => ({ browser, skip: false }),
        (error) => ({
          skip: `Chromium could not launch: ${error.message.split("\n")[0]}`,
        }),
      )
    : { skip: "no playwright module resolves" };

const { browser, skip } = await launch(findChromium());

after(async () => {
  await browser?.close();
});

/** the-behive's resolved stripes per scenario; `data-theme="light"` under a dark OS is Light. */
const BEHIVE = {
  Light: ["#39ff14", "#ff5f1f", "#ff355e"],
  Dark: ["#095300", "#ab3600", "#91002b"],
};
/** The default theme's stripes per mode. */
const DEFAULT = {
  Light: ["#48bb78", "#ed8936", "#ff5449"],
  Dark: ["#006d3c", "#944b00", "#ba1a1a"],
};
const modeOf = ([label]) =>
  /dark/.test(label) && !/"light"/.test(label) ? "Dark" : "Light";

describe("toast stripes in a real cascade", () => {
  SCENARIOS.forEach((scenario) => {
    const [label] = scenario;
    it(`keeps the-behive's stripes unchanged: ${label}`, { skip }, async () => {
      const values = await stripesIn(
        browser,
        [css(TOKENS), css(BRAND)],
        scenario,
      );
      assert.deepEqual(values, BEHIVE[modeOf(scenario)]);
    });

    it(`resolves the default theme's stripes: ${label}`, { skip }, async () => {
      const values = await stripesIn(browser, [css(TOKENS)], scenario);
      assert.deepEqual(values, DEFAULT[modeOf(scenario)]);
    });
  });

  it(
    "lets an app override --color-success reach the Light stripe",
    { skip },
    async () => {
      const [success] = await stripesIn(
        browser,
        [css(TOKENS), ":root { --color-success: #2e7d32; }"],
        SCENARIOS[0],
      );
      assert.equal(success, "#2e7d32");
    },
  );
});

/**
 * The root's `color-scheme` per scenario, in `SCENARIOS` order: the OS decides
 * when the page forces nothing, and a forced scheme wins over the OS, so the
 * browser's own controls and scrollbars match the colors on the page. A
 * forced light is `light dark`, not a light-only scheme, so Chrome's automatic
 * dark mode does not repaint a page the visitor switched to light.
 */
const COLOR_SCHEMES = ["light dark", "dark", "dark", "light dark"];

describe("color-scheme in a real cascade", () => {
  SCENARIOS.forEach((scenario, index) => {
    const [label] = scenario;
    it(
      `follows the page's scheme with tokens.scss: ${label}`,
      { skip },
      async () => {
        assert.equal(
          await colorSchemeIn(browser, [css(TOKENS)], scenario),
          COLOR_SCHEMES[index],
        );
      },
    );

    it(
      `follows the page's scheme with The Rainbow Portal's brand sheet: ${label}`,
      { skip },
      async () => {
        assert.equal(
          await colorSchemeIn(browser, [css(TOKENS), css(RAINBOW)], scenario),
          COLOR_SCHEMES[index],
        );
      },
    );
  });
});
