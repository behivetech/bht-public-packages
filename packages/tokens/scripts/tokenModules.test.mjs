/**
 * Tests for the token modules: the generator that writes `tokens.scss` also writes the typed token
 * object, the web fallbacks and the native token object from one source, and `tokens.scss` stays what it
 * was. The native values are checked against the committed sheet, read back the way a browser would
 * (declarations, `var()` chains), not against the tables the generator used.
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
import prettier from "prettier";
import { breakpoints } from "../src/breakpoints.ts";
import { tokens } from "../../blocks/core/src/tokens.ts";
import { nativeTokens } from "../../blocks/builder/src/native-tokens.ts";
import { webTokens } from "../../blocks/builder/src/web-tokens.ts";

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const PACKAGE = join(SCRIPTS, "..");
const PACKAGES = join(PACKAGE, "..");
const GENERATOR = join(SCRIPTS, "generateTokens.mjs");
const WORKDIR = mkdtempSync(join(tmpdir(), "token-modules-test-"));
const REM_DP = 16;

/** The files the generator writes, committed, by path under `packages/`. */
const MODULE_FILES = [
  "blocks/core/src/tokens.ts",
  "blocks/builder/src/web-tokens.ts",
  "blocks/builder/src/native-tokens.ts",
  "tokens/src/breakpoints.ts",
  "tokens/breakpoints.scss",
];

const committed = (file) => readFileSync(join(PACKAGES, file), "utf8");
const SHEET = committed("tokens/tokens.scss");

after(() => rmSync(WORKDIR, { recursive: true, force: true }));

/** The environment without any BRAND_* or INIT_CWD left over from the shell that runs the tests. */
const cleanEnv = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.startsWith("BRAND_") && key !== "INIT_CWD",
    ),
  );

/** The body of the rule that starts with `opening` (a line at column 0), up to its closing `}`. */
const ruleBody = (sheet, opening) => {
  const start = sheet.indexOf(`\n${opening} {`) + opening.length + 4;
  return sheet.slice(start, sheet.indexOf("\n}", start));
};

/** `--name: value;` declarations of a rule body (a value may run over several lines). */
const declarations = (body) =>
  Object.fromEntries(
    [...body.matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm)].map(
      ([, name, value]) => [name, value.replace(/\s+/g, " ").trim()],
    ),
  );

const LIGHT = declarations(ruleBody(SHEET, ":root"));
const DARK = declarations(ruleBody(SHEET, ':root[data-theme="dark"]'));
const ALL = {
  ...declarations(SHEET),
  ...LIGHT,
};

/** A value with `var(--x)` chains resolved, as the browser would for the given scheme's declarations. */
const resolve = (value, scheme) => {
  let out = value;
  const chain = /^var\(--([\w-]+)\)$/;
  while (chain.test(out)) {
    const [, name] = out.match(chain);
    out = scheme[name] ?? ALL[name];
  }
  return out;
};

/** What a native value is, from the CSS the sheet declares: written without reading the generator's tables. */
const nativeOf = (kind, css) => {
  const number = Number.parseFloat(css);
  const byKind = {
    color: () => css,
    length: () => (css.endsWith("rem") ? number * REM_DP : number),
    number: () => number,
    font: () => css.split(",")[0].replace(/"/g, "").trim(),
    weight: () => css,
    tracking: () => number,
    duration: () => number,
    easing: () => css,
    shadow: () => css,
  };
  return byKind[kind]();
};

/** Every leaf of the `tokens` object with the path it sits at. */
const leaves = (node, path = []) =>
  Object.entries(node).flatMap(([key, value]) =>
    typeof value.name === "string"
      ? [{ path: [...path, key], token: value }]
      : leaves(value, [...path, key]),
  );

/** The kind a leaf's path implies, by the rules of contract 6.1 (used to read the sheet back). */
const KIND_OF_PART = {
  size: "length",
  lineHeight: "length",
  weight: "weight",
  tracking: "tracking",
  font: "font",
};
const kindOf = ({ path }) => {
  const [group, key, part] = path;
  const byGroup = {
    color: "color",
    elevation: "shadow",
    spacing: "length",
    shape: "length",
    state: "number",
    motion: key.startsWith("duration") ? "duration" : "easing",
    type: key.endsWith("Font") ? "font" : KIND_OF_PART[part],
  };
  return byGroup[group];
};

describe("the generator", () => {
  const out = join(WORKDIR, "sheet.scss");
  const run = spawnSync(process.execPath, ["--import", "tsx", GENERATOR], {
    cwd: PACKAGE,
    env: { ...cleanEnv(), BRAND_OUT: out, BRAND_TOKENS_DIR: WORKDIR },
    encoding: "utf8",
  });

  it("runs", () => {
    assert.equal(run.status, 0, run.stderr);
  });

  it("writes the committed token modules and breakpoints.scss, byte for byte", () => {
    MODULE_FILES.forEach((file) => {
      assert.equal(
        readFileSync(join(WORKDIR, file), "utf8"),
        committed(file),
        file,
      );
    });
  });

  it("writes tokens.scss unchanged: the same sheet, whether or not the token modules exist", async () => {
    const filepath = join(PACKAGE, "tokens.scss");
    const regenerated = await prettier.format(
      readFileSync(out, "utf8").replace(/ BRAND_OUT=\S+/, ""),
      { ...(await prettier.resolveConfig(filepath)), filepath },
    );
    assert.equal(regenerated, SHEET);
  });

  it("writes no token module for an app's own sheet", () => {
    const appOut = join(WORKDIR, "app-brand.scss");
    const app = spawnSync(process.execPath, ["--import", "tsx", GENERATOR], {
      cwd: PACKAGE,
      env: { ...cleanEnv(), BRAND_OUT: appOut },
      encoding: "utf8",
    });
    assert.equal(app.status, 0, app.stderr);
    assert.doesNotMatch(app.stdout, /token modules/);
  });
});

describe("the token object", () => {
  const all = leaves(tokens);

  it("follows contract 6.1: --md-sys- dropped, first word the group, the rest camelCase", () => {
    assert.equal(tokens.color.onPrimary.name, "md-sys-color-on-primary");
    assert.equal(
      tokens.type.labelLarge.size.name,
      "md-sys-typescale-label-large-size",
    );
    assert.equal(
      tokens.type.labelLarge.lineHeight.name,
      "md-sys-typescale-label-large-line-height",
    );
    assert.equal(tokens.shape.cornerFull.name, "md-sys-shape-corner-full");
    assert.equal(tokens.state.hoverOpacity.name, "md-sys-state-hover-opacity");
    assert.equal(
      tokens.motion.durationShort2.name,
      "md-sys-motion-duration-short-2",
    );
    assert.equal(
      tokens.motion.easingStandard.name,
      "md-sys-motion-easing-standard",
    );
    assert.equal(tokens.spacing[4].name, "spacing-4");
    assert.equal(tokens.elevation.level2.name, "md-sys-elevation-2");
  });

  it("refers to a custom property the sheet declares, for every token", () => {
    all.forEach(({ token }) => {
      assert.ok(token.name in ALL, `--${token.name} is not in tokens.scss`);
    });
  });

  it("holds no value: a reference is the custom property name and nothing else", () => {
    assert.deepEqual(Object.keys(tokens.color.primary), ["name"]);
    assert.doesNotMatch(JSON.stringify(tokens), /#[0-9a-f]{6}|rem|ms"/);
  });

  it("has an entry in the web and native objects for every token, and no other", () => {
    const names = all.map(({ token }) => token.name).sort();
    assert.deepEqual(Object.keys(webTokens).sort(), names);
    assert.deepEqual(Object.keys(nativeTokens.light).sort(), names);
    assert.deepEqual(Object.keys(nativeTokens.dark).sort(), names);
  });

  it("covers every color role of the sheet, in both schemes", () => {
    const roles = Object.keys(LIGHT).filter((name) =>
      name.startsWith("md-sys-color-"),
    );
    const roleTokens = Object.values(tokens.color).filter(({ name }) =>
      name.startsWith("md-sys-color-"),
    );
    assert.equal(roles.length, roleTokens.length);
    roles.forEach((name) =>
      assert.ok(name in DARK, `${name} has no dark value`),
    );
  });

  it("adds the status tone, text and tint colors, which have no MD3 role", () => {
    assert.deepEqual(
      Object.keys(tokens.color)
        .filter((key) => /^(success|warning|info)/.test(key))
        .sort(),
      [
        "info",
        "infoSurface",
        "infoText",
        "success",
        "successSurface",
        "successText",
        "warning",
        "warningSurface",
        "warningText",
      ],
    );
    // the vivid tone of a stripe: one value in both schemes, the one the sheet declares
    ["light", "dark"].forEach((scheme) => {
      assert.equal(nativeTokens[scheme]["color-success"], "#48bb78", scheme);
      assert.equal(nativeTokens[scheme]["color-warning"], "#ed8936", scheme);
    });
    assert.equal(ALL["color-success"], webTokens["color-success"]);
    assert.equal(ALL["color-warning"], webTokens["color-warning"]);
    assert.equal(nativeTokens.light["color-success-text"], "#006d3c");
    assert.equal(nativeTokens.dark["color-success-text"], "#64c58d");
    assert.equal(nativeTokens.light["color-warning-text"], "#914a00");
    assert.equal(nativeTokens.dark["color-warning-text"], "#f09f5b");
    assert.equal(
      nativeTokens.dark["color-success-surface"],
      "rgba(72, 187, 120, 0.15)",
    );
  });
});

describe("the web fallbacks", () => {
  it("are the token's light value, resolved through var() chains", () => {
    Object.entries(webTokens).forEach(([name, fallback]) => {
      assert.equal(fallback, resolve(`var(--${name})`, LIGHT), name);
    });
  });

  it("make the contract's example: var(--md-sys-color-primary, #64558f)", () => {
    const { name } = tokens.color.primary;
    assert.equal(
      `var(--${name}, ${webTokens[name]})`,
      "var(--md-sys-color-primary, #64558f)",
    );
  });
});

describe("the native token object", () => {
  const all = leaves(tokens);

  it("has the value the sheet declares for light, for every token", () => {
    all.forEach((leaf) => {
      const css = resolve(`var(--${leaf.token.name})`, LIGHT);
      assert.deepEqual(
        nativeTokens.light[leaf.token.name],
        nativeOf(kindOf(leaf), css),
        `${leaf.token.name} (light)`,
      );
    });
  });

  it("has the value the sheet declares for dark, for every token", () => {
    all.forEach((leaf) => {
      const css = resolve(`var(--${leaf.token.name})`, DARK);
      assert.deepEqual(
        nativeTokens.dark[leaf.token.name],
        nativeOf(kindOf(leaf), css),
        `${leaf.token.name} (dark)`,
      );
    });
  });

  it("differs between schemes for colors and nowhere else", () => {
    const differing = all
      .filter(
        ({ token }) =>
          nativeTokens.light[token.name] !== nativeTokens.dark[token.name],
      )
      .map((leaf) => kindOf(leaf));
    assert.ok(differing.length > 0);
    assert.deepEqual([...new Set(differing)], ["color"]);
  });

  it("uses the units of contract 6.3", () => {
    assert.equal(nativeTokens.light["md-sys-color-primary"], "#64558f");
    assert.equal(nativeTokens.light["spacing-4"], 16);
    assert.equal(nativeTokens.light["md-sys-shape-corner-full"], 9999);
    assert.equal(
      nativeTokens.light["md-sys-typescale-label-large-font"],
      "Inter",
    );
    assert.equal(
      nativeTokens.light["md-sys-typescale-label-large-weight"],
      "500",
    );
    assert.equal(
      nativeTokens.light["md-sys-typescale-label-large-line-height"],
      20,
    );
    assert.equal(nativeTokens.light["md-sys-motion-duration-short-2"], 100);
    assert.equal(nativeTokens.dark["md-sys-elevation-0"], "none");
    assert.equal(
      nativeTokens.light["md-sys-elevation-2"],
      LIGHT["md-sys-elevation-2"],
    );
  });
});

describe("the breakpoints", () => {
  it("are the ones breakpoints.scss declares, in px", () => {
    const sheet = committed("tokens/breakpoints.scss");
    Object.entries(breakpoints).forEach(([name, px]) => {
      const [, rem] = sheet.match(
        new RegExp(`\\$breakpoint-${name}: ([\\d.]+)rem;`),
      );
      assert.equal(Number(rem) * REM_DP, px, name);
    });
  });

  it("adds the outline over a scrim: onScrim at 70%, one resolved value everywhere", () => {
    ["light", "dark"].forEach((scheme) => {
      assert.equal(
        nativeTokens[scheme]["color-on-scrim-outline"],
        "rgba(255, 255, 255, 0.7)",
        scheme,
      );
    });
    assert.equal(
      webTokens["color-on-scrim-outline"],
      "rgba(255, 255, 255, 0.7)",
    );
    assert.ok("onScrimOutline" in tokens.color);
    assert.match(
      readFileSync(join(import.meta.dirname, "..", "tokens.scss"), "utf8"),
      /--color-on-scrim-outline: rgba\(255, 255, 255, 0\.7\);/,
    );
  });
});
