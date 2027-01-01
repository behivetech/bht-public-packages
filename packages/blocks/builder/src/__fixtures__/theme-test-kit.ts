import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll } from "vitest";
import { checkA11y } from "../a11y-checks.js";
import { a11yOptionsOf } from "../a11y-options.js";

/** Helpers of the theme tests: packages made on disk in a scratch folder that is removed afterwards. */
const scratch = mkdtempSync(join(tmpdir(), "a11y-theme-"));
let counter = 0;

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

/** A new package in the scratch folder with these `blocks` settings. Returns the path of its block file. */
export const makePackage = (blocks: Record<string, unknown>): string => {
  counter += 1;
  const dir = join(scratch, `pkg-${counter}`);

  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({ type: "module", blocks: { native: false, ...blocks } }),
  );

  return join(dir, "demo.block.ts");
};

/** The accessibility findings of a definition in a package, optionally of one id. */
export const findingsOf = (file: string, definition: object, id?: string) =>
  checkA11y("BHT__Demo", definition, file, a11yOptionsOf(file)).filter(
    (finding) => id === undefined || finding.id === id,
  );
