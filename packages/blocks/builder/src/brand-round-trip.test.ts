import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { a11yOptionsOf } from "./a11y-options.js";
import { makePackage } from "./__fixtures__/theme-test-kit.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const TOKENS = join(HERE, "..", "..", "..", "tokens");

/** The options eventronaut's committed sheet was generated with (its banner), whose accents include green and orange. */
const EVENTRONAUT = {
  BRAND_SOURCE: "#39FF14",
  BRAND_SCHEME: "tonalspot",
  BRAND_TERTIARY: "#FF00CC",
  BRAND_TONE_MAP: "neon",
  BRAND_SECONDARY: "#00F0FF",
  BRAND_ERROR: "#FF355E",
  BRAND_ON_CONTAINER: "white",
  BRAND_NEUTRAL: "305:18",
  BRAND_ACCENTS:
    "red:#FF355E,orange:#FF5F1F,yellow:#FFFF33,green:#39FF14,teal:#00F0FF,blue:#2C75FF,violet:#BC13FE,pink:#FF00CC",
  BRAND_HEADING_FONT: "Bricolage Grotesque",
  BRAND_BODY_FONT: "Figtree",
  BRAND_HEADING_WEIGHT: "700",
  BRAND_MEDIUM_WEIGHT: "600",
  BRAND_COLORS_ONLY: "1",
  BRAND_ID: "eventronaut",
};

describe("a table the tokens generator writes", () => {
  it("is read by blocks.brand for a brand with green and orange accents, with the status colors the accents replace", () => {
    const file = makePackage({ brand: "brand.native.json" });
    const out = join(dirname(file), "brand.native.json");
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith("BRAND_")),
    );
    const run = spawnSync(
      process.execPath,
      ["--import", "tsx", join(TOKENS, "scripts", "generateTokens.mjs")],
      {
        cwd: TOKENS,
        env: { ...env, ...EVENTRONAUT, BRAND_NATIVE_OUT: out },
        encoding: "utf8",
      },
    );

    expect(run.status, run.stderr).toBe(0);
    const table = JSON.parse(readFileSync(out, "utf8"));
    const { theme } = a11yOptionsOf(file);

    expect(table.colors.light["color-success"]).toBeDefined();
    expect(table.colors.light["color-warning"]).toBeDefined();
    expect(theme.brand).toBe("eventronaut");
    expect(theme.light["brand-green-vivid"]).toBe("#39ff14");
    expect(theme.dark["color-warning-surface"]).toBe(
      table.colors.dark["color-warning-surface"],
    );
  });
});
