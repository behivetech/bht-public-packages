/**
 * Compares a generated brand sheet with the Figma color variables, and checks
 * the contrast of every pair that puts text on a neon fill.
 *
 *     node packages/tokens/scripts/compareBrandToFigma.mjs \
 *       apps/the-behive/src/app/brand.scss [--table]
 *
 * The Figma side is `figma-brand.snapshot.txt` beside this file: the `Color` and
 * `Status` collections in Light and Dark and the `Brand/rainbow` stops, read
 * from the file through the Figma API. Every `--md-sys-color-*` and `--brand-*`
 * in the sheet must have a Figma variable of the same value in both modes, and
 * the other way round. Exit code 1 on any difference, so a CI step or a reviewer
 * can run it. `--table` prints one row per token and mode instead of a summary.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FIXED_ROLES } from "./tokenTables.mjs";
import { MIN_TEXT_CONTRAST, contrast } from "./wcag.mjs";

const SNAPSHOT = join(
  dirname(fileURLToPath(import.meta.url)),
  "figma-brand.snapshot.txt",
);
const MODES = ["Light", "Dark"];
const MAX_ALIAS_DEPTH = 8;

/** Figma variable name -> the custom property the generator writes for it. */
function propertyFor(collection, name) {
  const rules = {
    Color: name.startsWith("rainbow/")
      ? `--brand-${name.slice("rainbow/".length)}`
      : `--md-sys-color-${name}`,
    Status: `--color-${name}`,
  };
  return rules[collection];
}

/** The snapshot as `{ tokens: Map(property -> { Light, Dark }), rainbow: [{ position, hex, variable }] }`. */
export function readFigma() {
  const tokens = new Map();
  const rainbow = [];
  readFileSync(SNAPSHOT, "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .forEach((line) => {
      const [kind, name, first, second] = line.split("|");
      if (kind === "rainbow") {
        rainbow.push({ position: Number(name), hex: first, variable: second });
      } else {
        tokens.set(propertyFor(kind, name), { Light: first, Dark: second });
      }
    });
  return { tokens, rainbow };
}

/** The body of the rule whose selector starts at `start`, brace-matched. */
function blockAt(css, start) {
  let depth = 0;
  let end = start;
  for (let i = css.indexOf("{", start); i < css.length; i += 1) {
    depth += css[i] === "{" ? 1 : 0;
    depth -= css[i] === "}" ? 1 : 0;
    if (depth === 0) {
      end = i;
      break;
    }
  }
  return css.slice(css.indexOf("{", start) + 1, end);
}

/** Every top-level rule that opens with `opener`, joined: the sheet splits its `:root` rules by purpose. */
function allBlocks(css, opener) {
  const blocks = [];
  for (
    let at = css.indexOf(opener);
    at !== -1;
    at = css.indexOf(opener, at + 1)
  ) {
    blocks.push(blockAt(css, at));
  }
  return blocks.join("\n");
}

/** The body of the first rule that opens with `opener`. */
const blockAfter = (css, opener) => blockAt(css, css.indexOf(opener));

const declarations = (block) =>
  Object.fromEntries(
    [...block.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map(([, key, value]) => [
      key,
      value.trim(),
    ]),
  );

/** The generated sheet as `{ Light: {prop: value}, Dark: {prop: value} }`, with `var()` aliases followed. */
export function readSheet(path) {
  const css = readFileSync(path, "utf8").replace(/\/\/.*$/gm, "");
  const light = declarations(allBlocks(css, ":root {"));
  const dark = {
    ...light,
    ...declarations(blockAfter(css, ':root[data-theme="dark"]')),
  };
  const media = declarations(
    blockAfter(
      blockAfter(css, "@media (prefers-color-scheme: dark)"),
      ":root:not",
    ),
  );
  const resolve = (scope, value, depth = 0) => {
    const alias = /^var\((--[a-z0-9-]+)\)$/.exec(value);
    return alias && depth < MAX_ALIAS_DEPTH
      ? resolve(scope, scope[alias[1]], depth + 1)
      : value;
  };
  const resolved = (scope) =>
    Object.fromEntries(
      Object.entries(scope).map(([key, value]) => [key, resolve(scope, value)]),
    );
  return {
    Light: resolved(light),
    Dark: resolved(dark),
    Media: resolved({ ...light, ...media }),
  };
}

/** One row per token and mode: the Figma value, the output value and whether they agree. */
export function compare(figma, sheet) {
  const rows = [];
  figma.tokens.forEach((values, property) => {
    MODES.forEach((mode) => {
      const output = sheet[mode][property];
      rows.push({
        property,
        mode,
        figma: values[mode],
        output,
        ok: output?.toLowerCase() === values[mode],
      });
    });
  });
  const extras = Object.keys({ ...sheet.Light, ...sheet.Dark }).filter(
    (property) =>
      /^--(md-sys-color|brand)-/.test(property) &&
      property !== "--brand-rainbow" &&
      // a fixed role (`on-scrim`) is one value in both schemes and has no Figma variable
      !FIXED_ROLES.some(
        ([role]) =>
          property ===
          `--md-sys-color-${role.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
      ) &&
      !figma.tokens.has(property),
  );
  return { rows, extras };
}

/** The rainbow gradient must list the Figma stops' variables in order at the same positions. */
export function compareRainbow(figma, sheet) {
  const stops = [
    ...(sheet.Light["--brand-rainbow"] ?? "").matchAll(
      /var\((--brand-[a-z-]+)\) ([\d.]+)%/g,
    ),
  ];
  return figma.rainbow.map((stop, index) => {
    const found = stops[index];
    const expected = `--brand-${stop.variable.slice("rainbow/".length)}`;
    const positionOk =
      found && Math.abs(Number(found[2]) - stop.position * 100) < 0.01;
    return {
      stop: stop.variable,
      figma: `${stop.hex} at ${(stop.position * 100).toFixed(2)}%`,
      ok: Boolean(found && found[1] === expected && positionOk),
    };
  });
}

/** Black-on-neon pairs: every `-vivid` fill with its `on-*-vivid`, plus Dark role pairs. */
export function contrastPairs(sheet) {
  const vivid = Object.keys(sheet.Dark)
    .filter((property) => /^--brand-[a-z]+-vivid$/.test(property))
    .map((property) => [property, property.replace("--brand-", "--brand-on-")]);
  const roles = ["primary", "secondary", "tertiary", "error"].map((role) => [
    `--md-sys-color-${role}`,
    `--md-sys-color-on-${role}`,
  ]);
  return [...vivid, ...roles].map(([fill, text]) => {
    const ratio = contrast(sheet.Dark[fill], sheet.Dark[text]);
    return {
      fill,
      fillHex: sheet.Dark[fill],
      text,
      textHex: sheet.Dark[text],
      ratio,
      ok: ratio >= MIN_TEXT_CONTRAST && sheet.Dark[text] === "#000000",
    };
  });
}

function main() {
  const path = process.argv[2];
  if (!path) {
    throw new Error("usage: compareBrandToFigma.mjs <brand.scss> [--table]");
  }
  const figma = readFigma();
  const sheet = readSheet(path);
  const { rows, extras } = compare(figma, sheet);
  const rainbow = compareRainbow(figma, sheet);
  const pairs = contrastPairs(sheet);
  const drift = Object.keys(sheet.Dark).filter(
    (property) => sheet.Media[property] !== sheet.Dark[property],
  );
  const failures = [
    ...rows.filter((row) => !row.ok),
    ...rainbow.filter((row) => !row.ok),
    ...pairs.filter((row) => !row.ok),
    ...drift.map((property) => ({
      property,
      problem: "prefers-color-scheme block differs from data-theme=dark",
    })),
  ];

  if (process.argv.includes("--table")) {
    console.log(
      "| Token | Mode | Figma | Output | Match |\n| --- | --- | --- | --- | --- |",
    );
    rows.forEach((r) =>
      console.log(
        `| \`${r.property}\` | ${r.mode} | ${r.figma} | ${r.output ?? "missing"} | ${r.ok ? "yes" : "NO"} |`,
      ),
    );
    rainbow.forEach((r) =>
      console.log(
        `| \`--brand-rainbow\` stop \`${r.stop}\` | both | ${r.figma} | in gradient | ${r.ok ? "yes" : "NO"} |`,
      ),
    );
    console.log(
      "\n| Fill (Dark) | Text | Contrast | 4.5:1 and #000000 |\n| --- | --- | --- | --- |",
    );
    pairs.forEach((p) =>
      console.log(
        `| \`${p.fill}\` ${p.fillHex} | \`${p.text}\` ${p.textHex} | ${p.ratio.toFixed(2)}:1 | ${p.ok ? "yes" : "NO"} |`,
      ),
    );
  }
  console.log(
    `Figma tokens compared: ${figma.tokens.size} x 2 modes = ${rows.length} values, ${rows.filter((r) => r.ok).length} equal`,
  );
  console.log(
    `Rainbow stops: ${rainbow.filter((r) => r.ok).length}/${rainbow.length} match`,
  );
  console.log(
    `Output tokens with no Figma variable: ${extras.length ? extras.join(", ") : "none"}`,
  );
  console.log(
    `prefers-color-scheme dark block vs data-theme=dark: ${drift.length ? `${drift.length} differ` : "identical"}`,
  );
  console.log(
    `Contrast pairs on neon fills (Dark): ${pairs.filter((p) => p.ok).length}/${pairs.length} at 4.5:1 or better with #000000 text`,
  );
  failures.forEach((f) => console.log("FAIL", JSON.stringify(f)));
  process.exitCode = failures.length || extras.length ? 1 : 0;
}

// Run as a command, not when the tests import the functions above.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
