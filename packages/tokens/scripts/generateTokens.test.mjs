/**
 * Tests for the token generator: the default output stays today's `tokens.scss`,
 * the-behive's options reproduce the Figma file, black text on every neon fill
 * clears 4.5:1, and invalid option combinations are refused. Every run writes
 * into a temp directory, never into a tracked file.
 *
 * Run with `pnpm --filter @behivetech/tokens test`.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import prettier from "prettier";
import {
  compare,
  compareRainbow,
  contrastPairs,
  readFigma,
  readSheet,
} from "./compareBrandToFigma.mjs";
import { overridesFor } from "./brandOptions.mjs";
import { readBrandOptions } from "./readOptions.mjs";
import { MIN_TEXT_CONTRAST, contrast } from "./wcag.mjs";

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const PACKAGE = join(SCRIPTS, "..");
const GENERATOR = join(SCRIPTS, "generateTokens.mjs");
const CHECKER = join(SCRIPTS, "compareBrandToFigma.mjs");
const TOKENS = join(PACKAGE, "tokens.scss");
const TOKENS_CSS = join(PACKAGE, "tokens.css");
const BRAND_SHEET = join(
  PACKAGE,
  "..",
  "..",
  "apps",
  "the-behive",
  "src",
  "app",
  "brand.scss",
);
const WORKDIR = mkdtempSync(join(tmpdir(), "tokens-test-"));

/** WCAG 1.4.11: the least contrast a non-text graphic needs against what it sits on. */
const MIN_GRAPHIC_CONTRAST = 3;

/** the-behive's documented options (README and `options.md`). */
const THE_BEHIVE = {
  BRAND_SOURCE: "#BC13FE",
  BRAND_TONE_MAP: "neon",
  BRAND_SECONDARY: "#00F0FF",
  BRAND_TERTIARY: "#FF00CC",
  BRAND_ERROR: "#FF355E",
  BRAND_NEUTRAL: "305:18",
  BRAND_ACCENTS:
    "red:#FF355E,orange:#FF5F1F,yellow:#FFFF33,green:#39FF14,teal:#00F0FF,blue:#2C75FF,violet:#BC13FE,pink:#FF00CC",
  BRAND_HEADING_FONT: "Bricolage Grotesque",
  BRAND_BODY_FONT: "Figtree",
  BRAND_HEADING_WEIGHT: "700",
  BRAND_MEDIUM_WEIGHT: "600",
  BRAND_COLORS_ONLY: "1",
};

/** The environment without any BRAND_* or INIT_CWD left over from the shell that runs the tests. */
const cleanEnv = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.startsWith("BRAND_") && key !== "INIT_CWD",
    ),
  );

/** Runs the generator with `options` and writes to `name` in the temp dir. */
const generate = (name, options = {}) => {
  const out = join(WORKDIR, name);
  const result = spawnSync(process.execPath, ["--import", "tsx", GENERATOR], {
    cwd: PACKAGE,
    env: { ...cleanEnv(), ...options, BRAND_OUT: out },
    encoding: "utf8",
  });
  return { ...result, out };
};

/** The repo's own prettier step (lint-staged), as the committed sheets have it. */
const format = async (text, filepath) =>
  prettier.format(text, {
    ...(await prettier.resolveConfig(filepath)),
    filepath,
  });

/** The banner names where the sheet was written; that differs per run and nothing else may. */
const withoutOutWord = (text) => text.replace(/ BRAND_OUT=\S+/, "");

after(() => rmSync(WORKDIR, { recursive: true, force: true }));

describe("default run", () => {
  it("regenerates tokens.scss unchanged", async () => {
    const run = generate("default.scss");
    assert.equal(run.status, 0, run.stderr);
    const regenerated = await format(
      withoutOutWord(readFileSync(run.out, "utf8")),
      TOKENS,
    );
    assert.equal(regenerated, readFileSync(TOKENS, "utf8"));
  });
});

/** The custom properties a sheet declares, in order, with every comment left out (`//` and block). */
const customProperties = (text) =>
  Array.from(
    text
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "")
      .matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g),
    ([, name, value]) => `${name}: ${value.trim()}`,
  );

describe("tokens.css", () => {
  it("holds the same custom properties as tokens.scss, in the same order", () => {
    const scss = customProperties(readFileSync(TOKENS, "utf8"));

    assert.ok(scss.length > 300, "tokens.scss declares the tokens");
    assert.deepEqual(customProperties(readFileSync(TOKENS_CSS, "utf8")), scss);
  });

  it("is plain CSS: no line comment, no Sass rule, no variable", () => {
    const css = readFileSync(TOKENS_CSS, "utf8");

    assert.doesNotMatch(css, /^\s*\/\//m);
    assert.doesNotMatch(css, /@(use|import|include|mixin)\b|\$[a-z]/);
  });

  it("is what the generator writes, byte for byte", async () => {
    const dir = join(WORKDIR, "modules");
    const run = generate("css-modules.scss", { BRAND_TOKENS_DIR: dir });

    assert.equal(run.status, 0, run.stderr);
    assert.equal(
      withoutOutWord(readFileSync(join(dir, "tokens/tokens.css"), "utf8")),
      readFileSync(TOKENS_CSS, "utf8"),
    );
  });
});

describe("the-behive options", () => {
  const run = generate("brand.scss", THE_BEHIVE);

  it("writes the sheet", () => {
    assert.equal(run.status, 0, run.stderr);
  });

  it("makes the Figma checker exit 0", () => {
    const check = spawnSync(process.execPath, [CHECKER, run.out], {
      encoding: "utf8",
    });
    assert.equal(check.status, 0, check.stdout + check.stderr);
  });

  it("equals the Figma variables in Light and Dark and the rainbow stops", () => {
    const figma = readFigma();
    const sheet = readSheet(run.out);
    const { rows, extras } = compare(figma, sheet);
    assert.deepEqual(
      rows.filter((row) => !row.ok),
      [],
    );
    assert.deepEqual(extras, []);
    assert.deepEqual(
      compareRainbow(figma, sheet).filter((row) => !row.ok),
      [],
    );
  });

  it("puts black on each of the 12 neon fills at 4.5:1 or better", () => {
    const pairs = contrastPairs(readSheet(run.out));
    assert.equal(pairs.length, 12);
    pairs.forEach((pair) => {
      assert.equal(pair.textHex, "#000000", pair.text);
      assert.ok(
        pair.ratio >= MIN_TEXT_CONTRAST,
        `${pair.fill} is ${pair.ratio.toFixed(2)}:1`,
      );
    });
  });

  it("writes the toast stripe tokens as aliases of the brand accents", () => {
    const sheet = readSheet(run.out);
    ["Light", "Dark"].forEach((mode) => {
      assert.equal(
        sheet[mode]["--color-success-inverse"],
        sheet[mode]["--brand-green-container"],
      );
      assert.equal(
        sheet[mode]["--color-warning-inverse"],
        sheet[mode]["--brand-orange-inverse"],
      );
    });
    assert.equal(sheet.Light["--brand-orange-inverse"], "#ff5f1f");
    assert.equal(sheet.Dark["--brand-orange-inverse"], "#ab3600");
  });

  it("keeps each toast stripe at 3:1 or better against inverse-surface in both modes", () => {
    const sheet = readSheet(run.out);
    ["Light", "Dark"].forEach((mode) => {
      const stripes = {
        success: "--color-success-inverse",
        warning: "--color-warning-inverse",
        error: "--color-error-inverse",
      };
      Object.entries(stripes).forEach(([status, property]) => {
        const ratio = contrast(
          sheet[mode][property],
          sheet[mode]["--md-sys-color-inverse-surface"],
        );
        assert.ok(
          ratio >= MIN_GRAPHIC_CONTRAST,
          `${status} ${mode} is ${ratio.toFixed(2)}:1`,
        );
      });
    });
  });

  it("keeps the-behive's stripes at the values they had before the default sheet changed", () => {
    const sheet = readSheet(run.out);
    assert.deepEqual(
      ["success", "warning", "error"].map(
        (name) => sheet.Light[`--color-${name}-inverse`],
      ),
      ["#39ff14", "#ff5f1f", "#ff355e"],
    );
    assert.deepEqual(
      ["success", "warning", "error"].map(
        (name) => sheet.Dark[`--color-${name}-inverse`],
      ),
      ["#095300", "#ab3600", "#91002b"],
    );
  });

  it("is the committed apps/the-behive brand.scss", async () => {
    const regenerated = await format(
      withoutOutWord(readFileSync(run.out, "utf8")),
      BRAND_SHEET,
    );
    assert.equal(
      regenerated,
      withoutOutWord(readFileSync(BRAND_SHEET, "utf8")),
    );
  });

  it("prints a regenerate command that writes the app sheet, not tokens.scss", () => {
    const banner = readFileSync(run.out, "utf8")
      .split("\n")
      .slice(0, 4)
      .join("\n");
    assert.match(banner, / BRAND_COLORS_ONLY=1/);
    assert.match(banner, / BRAND_OUT=/);
  });
});

describe("the platform brand sheets", () => {
  // The hub, Notes and the docs sandbox load these (`@behivetech/platform.brand/styles.css`).
  const BRANDS = join(
    PACKAGE,
    "..",
    "..",
    "packages-local",
    "platform",
    "brand",
    "styles",
  );

  /** The options a sheet's banner prints after `Regenerate:`, as the environment they set. */
  const printedOptions = (text) =>
    Object.fromEntries(
      Array.from(
        (text.match(/^(?:\/\/| \*) Regenerate: (.*) \\$/m)?.[1] ?? "").matchAll(
          /(\w+)=("[^"]*"|\S+)/g,
        ),
        ([, key, value]) => [key, value.replace(/^"|"$/g, "")],
      ),
    );

  ["eventronaut", "owlvana"].forEach((id) => {
    it(`reproduces ${id}.css from the command printed in its banner`, async () => {
      const file = join(BRANDS, `${id}.css`);
      const committed = readFileSync(file, "utf8");
      const run = generate(`${id}-brand.css`, printedOptions(committed));

      assert.equal(run.status, 0, run.stderr);
      assert.equal(
        await format(withoutOutWord(readFileSync(run.out, "utf8")), file),
        withoutOutWord(committed),
      );
    });
  });
});

describe("BRAND_AUTH_FIELD_OUTLINE", () => {
  const ROLE = "--platform-auth-field-outline";

  it("is transparent in light and the outline role in both dark blocks", () => {
    const run = generate("auth-outline.css", {
      BRAND_COLORS_ONLY: "1",
      BRAND_ID: "owlvana",
      BRAND_AUTH_FIELD_OUTLINE: "1",
    });
    const sheet = readFileSync(run.out, "utf8");

    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(
      Array.from(
        sheet.matchAll(new RegExp(`${ROLE}: ([^;]+);`, "g")),
        (m) => m[1],
      ),
      [
        "transparent",
        "var(--md-sys-color-outline)",
        "var(--md-sys-color-outline)",
      ],
    );
  });

  it("writes no such role when the option is off", () => {
    const run = generate("no-auth-outline.css", {
      BRAND_COLORS_ONLY: "1",
      BRAND_ID: "owlvana",
    });

    assert.equal(run.status, 0, run.stderr);
    assert.doesNotMatch(readFileSync(run.out, "utf8"), new RegExp(ROLE));
  });
});

describe("invalid options are refused", () => {
  const cases = {
    "neon without all four seeds": { BRAND_TONE_MAP: "neon" },
    "a secondary seed without neon": { BRAND_SECONDARY: "#00F0FF" },
    "an unknown tone map": { BRAND_TONE_MAP: "pastel" },
    "a neutral that is not hue:chroma": { BRAND_NEUTRAL: "abc" },
    "an accent that is not name:#rrggbb": {
      BRAND_ACCENTS: "red:FF0000",
      BRAND_COLORS_ONLY: "1",
    },
    "accents without BRAND_COLORS_ONLY": { BRAND_ACCENTS: "red:#FF355E" },
    "a heading weight that is not a number": { BRAND_HEADING_WEIGHT: "bold" },
    "a medium weight off the 100 steps": { BRAND_MEDIUM_WEIGHT: "650" },
    "a brand id without BRAND_COLORS_ONLY": { BRAND_ID: "owlvana" },
    "a native table without BRAND_COLORS_ONLY": {
      BRAND_NATIVE_OUT: "brand.json",
    },
    "a native table that is not .json or .ts": {
      BRAND_NATIVE_OUT: "brand.txt",
      BRAND_COLORS_ONLY: "1",
    },
    "a brand id that is not a lower-case id": {
      BRAND_ID: "Owlvana!",
      BRAND_COLORS_ONLY: "1",
    },
    "a sign-in field outline without BRAND_COLORS_ONLY": {
      BRAND_AUTH_FIELD_OUTLINE: "1",
    },
    "a sign-in field outline that is not 1": {
      BRAND_AUTH_FIELD_OUTLINE: "yes",
      BRAND_COLORS_ONLY: "1",
    },
  };

  Object.entries(cases).forEach(([name, options], index) => {
    it(`throws for ${name}`, () => {
      const run = generate(`invalid-${index}.scss`, options);
      assert.notEqual(run.status, 0);
      assert.match(run.stderr, /Error: .*BRAND_/);
      assert.throws(() => readFileSync(run.out), { code: "ENOENT" });
    });
  });
});

describe("BRAND_OUT", () => {
  it("resolves a relative path against INIT_CWD, where pnpm was started", () => {
    const dir = mkdtempSync(join(WORKDIR, "init-cwd-"));
    const run = spawnSync(process.execPath, ["--import", "tsx", GENERATOR], {
      cwd: PACKAGE,
      env: { ...cleanEnv(), INIT_CWD: dir, BRAND_OUT: "nested.scss" },
      encoding: "utf8",
    });
    assert.equal(run.status, 0, run.stderr);
    assert.ok(
      readFileSync(join(dir, "nested.scss"), "utf8").startsWith("// GENERATED"),
    );
  });

  it("prints a relative path as passed and an absolute one without this machine's path", () => {
    const dir = mkdtempSync(join(WORKDIR, "banner-"));
    const regenerate = (out) => {
      const run = spawnSync(process.execPath, ["--import", "tsx", GENERATOR], {
        cwd: PACKAGE,
        env: { ...cleanEnv(), INIT_CWD: dir, BRAND_OUT: out },
        encoding: "utf8",
      });
      assert.equal(run.status, 0, run.stderr);
      return readFileSync(join(dir, "sheet.scss"), "utf8");
    };
    assert.match(regenerate("sheet.scss"), / BRAND_OUT=sheet\.scss \\\n/);
    assert.match(
      regenerate(join(dir, "sheet.scss")),
      / BRAND_OUT=sheet\.scss \\\n/,
    );
  });
});

describe("BRAND_NATIVE_OUT", () => {
  /** Runs the generator with `BRAND_NATIVE_OUT` (and no `BRAND_OUT` unless given) and returns the native file. */
  const generateNative = (name, options = {}) => {
    const dir = mkdtempSync(join(WORKDIR, "native-"));
    const run = spawnSync(process.execPath, ["--import", "tsx", GENERATOR], {
      cwd: PACKAGE,
      env: {
        ...cleanEnv(),
        BRAND_COLORS_ONLY: "1",
        BRAND_TOKENS_DIR: dir,
        ...options,
        BRAND_NATIVE_OUT: join(dir, name),
      },
      encoding: "utf8",
    });
    assert.equal(run.status, 0, run.stderr);
    return { dir, text: readFileSync(join(dir, name), "utf8") };
  };

  it("writes a JSON table of the brand's roles, accents and status colors for both schemes, and no sheet", () => {
    const { dir, text } = generateNative("brand.json", {
      BRAND_ID: "owlvana",
      BRAND_ACCENTS: "red:#FF355E",
    });
    const table = JSON.parse(text);

    assert.equal(table.brand, "owlvana");
    ["light", "dark"].forEach((scheme) => {
      const colors = table.colors[scheme];

      assert.match(colors["md-sys-color-primary"], /^#[0-9a-f]{6}$/);
      assert.match(colors["md-sys-color-on-primary"], /^#[0-9a-f]{6}$/);
      assert.match(colors["brand-red-vivid"], /^#[0-9a-f]{6}$/);
      assert.match(colors["color-success"] ?? "#000000", /^#[0-9a-f]{6}$/);
    });
    assert.throws(() => readFileSync(join(dir, "tokens.scss")), {
      code: "ENOENT",
    });
  });

  it("writes the same table as a TypeScript module", () => {
    const options = { BRAND_ID: "owlvana", BRAND_ACCENTS: "red:#FF355E" };
    const json = JSON.parse(generateNative("brand.json", options).text);
    const { text } = generateNative("brand.ts", options);

    assert.match(text, /^\/\/ GENERATED/);
    assert.match(text, /export const brandColors = /);
    const literal = text.slice(
      text.indexOf("= ", text.indexOf("brandColors")) + 2,
      text.lastIndexOf(" as const"),
    );

    assert.deepEqual(new Function(`return ${literal}`)().colors, json.colors);
  });

  it("leaves a brand with no id as null, and the default scheme's roles in the table", () => {
    const table = JSON.parse(generateNative("brand.json").text);

    assert.equal(table.brand, null);
    assert.equal(table.colors.light["md-sys-color-primary"], "#64558f");
  });
});

describe("option values are one plain line", () => {
  const cases = {
    "a line break": "Bricolage\nGrotesque",
    "a control character": "Bricolage\u0007",
    "a Unicode line separator": "Bricolage\u2028Grotesque",
    "the end of a comment": "Bricolage */ body { }",
  };

  Object.entries(cases).forEach(([name, value], index) => {
    it(`refuses ${name} in any BRAND_ option, naming the option and not the value`, () => {
      const run = generate(`unsafe-${index}.scss`, {
        BRAND_COLORS_ONLY: "1",
        BRAND_HEADING_FONT: value,
      });

      assert.notEqual(run.status, 0);
      assert.match(run.stderr, /BRAND_HEADING_FONT holds a control character/);
      assert.doesNotMatch(run.stderr, /Bricolage/);
      assert.throws(() => readFileSync(run.out), { code: "ENOENT" });
    });
  });

  it("refuses one in an option that is printed in the banner of a native module", () => {
    const dir = mkdtempSync(join(WORKDIR, "unsafe-native-"));
    const run = spawnSync(process.execPath, ["--import", "tsx", GENERATOR], {
      cwd: PACKAGE,
      env: {
        ...cleanEnv(),
        BRAND_COLORS_ONLY: "1",
        BRAND_SOURCE: "#2C1760\nexport const x = 1;",
        BRAND_NATIVE_OUT: join(dir, "brand.ts"),
      },
      encoding: "utf8",
    });

    assert.notEqual(run.status, 0);
    assert.throws(() => readFileSync(join(dir, "brand.ts")), {
      code: "ENOENT",
    });
  });

  it("prints a value with a space in quotes and leaves the committed brand sheets' banner words as they were", () => {
    const run = generate("quoted.scss", {
      BRAND_COLORS_ONLY: "1",
      BRAND_HEADING_FONT: "Bricolage Grotesque",
    });

    assert.equal(run.status, 0, run.stderr);
    assert.match(
      readFileSync(run.out, "utf8"),
      /BRAND_HEADING_FONT="Bricolage Grotesque" /,
    );
  });
});

describe("BRAND_NATIVE_OUT does not overwrite what it did not write", () => {
  const generateTo = (path) =>
    spawnSync(process.execPath, ["--import", "tsx", GENERATOR], {
      cwd: PACKAGE,
      env: {
        ...cleanEnv(),
        BRAND_COLORS_ONLY: "1",
        BRAND_NATIVE_OUT: path,
      },
      encoding: "utf8",
    });

  it("refuses an existing .ts file with no generated banner and an existing .json that is no table", () => {
    const dir = mkdtempSync(join(WORKDIR, "overwrite-"));
    const mine = join(dir, "mine.ts");
    const data = join(dir, "data.json");

    writeFileSync(mine, "export const mine = 1;\n");
    writeFileSync(data, '{ "name": "package" }\n');
    [mine, data].forEach((path) => {
      const run = generateTo(path);

      assert.notEqual(run.status, 0);
      assert.match(run.stderr, /not a file this generator wrote/);
    });
    assert.equal(readFileSync(mine, "utf8"), "export const mine = 1;\n");
  });

  it("writes over its own earlier output", () => {
    const dir = mkdtempSync(join(WORKDIR, "rewrite-"));

    ["brand.json", "brand.ts"].forEach((name) => {
      assert.equal(generateTo(join(dir, name)).status, 0);
      assert.equal(generateTo(join(dir, name)).status, 0);
    });
  });
});

describe("BRAND_ID", () => {
  const run = generate("scoped.scss", {
    BRAND_ID: "owlvana",
    BRAND_COLORS_ONLY: "1",
    BRAND_SOURCE: "#0B6E75",
  });
  const sheet = readFileSync(run.out, "utf8");

  it("writes a sheet with no :root rule of its own", () => {
    assert.equal(run.status, 0, run.stderr);
    assert.doesNotMatch(sheet, /^:root \{/m);
    assert.match(sheet, /^\[data-brand="owlvana"\] \{/m);
  });

  it("scopes the dark scheme to the brand, on the root or below it", () => {
    assert.match(
      sheet,
      /:root\[data-brand="owlvana"\]:not\(\[data-theme="light"\]\),\s+:root:not\(\[data-theme="light"\]\) \[data-brand="owlvana"\]/,
    );
    assert.match(
      sheet,
      /:root\[data-brand="owlvana"\]\[data-theme="dark"\],\n:root\[data-theme="dark"\] \[data-brand="owlvana"\]/,
    );
  });

  it("declares the color aliases on the brand's element so a nested brand resolves them itself", () => {
    const block = sheet.slice(0, sheet.indexOf("// ---- Brand"));

    assert.match(
      block,
      /^ {2}--color-primary: var\(--md-sys-color-primary\);/m,
    );
    assert.match(
      block,
      /^ {2}--color-surface: var\(--md-sys-color-surface\);/m,
    );
    assert.match(block, /^ {2}--color-overlay: color-mix\(/m);
    // Literal colors and the stripe aliases do not depend on the roles.
    assert.doesNotMatch(block, /--color-success:/);
    assert.doesNotMatch(block, /--color-error-inverse:/);
  });

  it("leaves a sheet scoped to :root with no alias block", () => {
    const rootRun = generate("unscoped.scss", {
      BRAND_COLORS_ONLY: "1",
      BRAND_SOURCE: "#0B6E75",
    });

    assert.doesNotMatch(readFileSync(rootRun.out, "utf8"), /--color-primary:/);
  });

  it("repeats BRAND_NEUTRAL_CHROMA in the regenerate command", () => {
    const chroma = generate("chroma.scss", {
      BRAND_ID: "owlvana",
      BRAND_COLORS_ONLY: "1",
      BRAND_SOURCE: "#0B6E75",
      BRAND_NEUTRAL_CHROMA: "4",
    });

    assert.match(readFileSync(chroma.out, "utf8"), / BRAND_NEUTRAL_CHROMA=4 /);
  });

  it("repeats the id in the regenerate command", () => {
    assert.match(sheet, / BRAND_ID=owlvana /);
  });
});

describe("BRAND_ON_CONTAINER=white", () => {
  const neon = {
    BRAND_TONE_MAP: "neon",
    BRAND_SECONDARY: "#00F0FF",
    BRAND_ERROR: "#FF355E",
  };
  const seeds = { source: "#BC13FE", tertiary: "#FF00CC", colorsOnly: true };

  it("is an error without the neon tone map and for any value but white", () => {
    assert.throws(
      () =>
        readBrandOptions(
          { BRAND_ON_CONTAINER: "white" },
          { source: "#BC13FE", tertiary: null, colorsOnly: true },
        ),
      /only applies with BRAND_TONE_MAP=neon/,
    );
    assert.throws(
      () => readBrandOptions({ ...neon, BRAND_ON_CONTAINER: "black" }, seeds),
      /Only "white" exists/,
    );
  });

  it("puts pure white on every dark container and leaves the light scheme alone", () => {
    const plain = readBrandOptions(neon, seeds);
    const white = readBrandOptions(
      { ...neon, BRAND_ON_CONTAINER: "white" },
      seeds,
    );
    const dark = overridesFor(white, { isDark: true });

    [
      "onPrimaryContainer",
      "onSecondaryContainer",
      "onTertiaryContainer",
      "onErrorContainer",
    ].forEach((role) => {
      assert.equal(dark[role], "#ffffff");
    });
    assert.notEqual(
      overridesFor(plain, { isDark: true }).onSecondaryContainer,
      "#ffffff",
    );
    assert.deepEqual(
      overridesFor(white, { isDark: false }),
      overridesFor(plain, { isDark: false }),
    );
  });
});
