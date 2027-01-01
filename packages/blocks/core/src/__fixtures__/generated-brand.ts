import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { NativeBrand } from "../native-types.js";

/** The options Eventronaut's committed sheet was generated with: a brand whose roles differ from the registry's. */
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
  BRAND_COLORS_ONLY: "1",
  BRAND_ID: "eventronaut",
};

/**
 * A real brand table: the one the tokens generator writes (`BRAND_NATIVE_OUT`) for Eventronaut's options, never a
 * palette made up for a test, so a test of the runtime reads what an app hands to `BlockSchemeProvider`.
 *
 * @param tokensDir The `packages/tokens` folder, where the generator runs.
 * @throws Error with the generator's output when it fails.
 */
export const generatedBrand = (tokensDir: string): NativeBrand => {
  const work = mkdtempSync(join(tmpdir(), "generated-brand-"));
  const out = join(work, "brand.native.json");
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("BRAND_")),
  );
  const run = spawnSync(
    process.execPath,
    ["--import", "tsx", join(tokensDir, "scripts", "generateTokens.mjs")],
    {
      cwd: tokensDir,
      env: { ...inherited, ...EVENTRONAUT, BRAND_NATIVE_OUT: out },
      encoding: "utf8",
    },
  );

  if (run.status !== 0) {
    throw new Error(`the tokens generator failed: ${run.stderr}`);
  }
  const table = JSON.parse(readFileSync(out, "utf8")) as NativeBrand;

  rmSync(work, { recursive: true, force: true });

  return table;
};
