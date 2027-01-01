import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { nativePathFor, renderBlockOutputs } from "./build-file.js";
import { findingsOf, makePackage } from "./__fixtures__/theme-test-kit.js";
import { testAccent } from "./__fixtures__/accent/test-accent.block.js";
import { a11yOptionsOf } from "./a11y-options.js";
import { defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const HERE = dirname(fileURLToPath(import.meta.url));
const ACCENT_FILE = join(HERE, "__fixtures__/accent/test-accent.block.ts");

/** A package that names a brand table, written beside its `package.json`. */
const packageWith = (table: unknown, name = "brand.native.json") => {
  const file = makePackage({ brand: name });

  writeFileSync(
    join(dirname(file), name),
    typeof table === "string" ? table : JSON.stringify(table),
  );

  return file;
};

const PALE = {
  brand: "behive",
  colors: {
    light: { "brand-red-vivid": "#f5e0e0" },
    dark: { "brand-red-vivid": "#a30000" },
  },
};

describe("a package that names a brand table", () => {
  it("measures a pair against the brand's accent and names the brand and the scheme in the finding", () => {
    const file = packageWith(PALE);
    const errors = findingsOf(
      file,
      testAccent.definition,
      "a11y/contrast-text",
    );
    const text = errors.map((finding) => finding.message).join("\n");

    expect(errors.length).toBeGreaterThan(0);
    expect(errors.every((finding) => finding.level === "error")).toBe(true);
    expect(text).toContain("#f5e0e0");
    expect(text).toContain("light scheme of the behive brand");
  });

  it("passes the same block at the registry's values, where no table is named", () => {
    const file = makePackage({});

    expect(
      findingsOf(file, testAccent.definition, "a11y/contrast-text"),
    ).toEqual([]);
  });

  it("applies to native as well as the web", () => {
    const options = a11yOptionsOf(packageWith(PALE));

    expect(options.theme.native).toBe(true);
    expect(options.theme.brand).toBe("behive");
    expect(options.theme.light["brand-red-vivid"]).toBe("#f5e0e0");
    expect(options.theme.light["md-sys-color-primary"]).toBe("#64558f");
  });

  it("names the brand by the file when the table has no id", () => {
    const options = a11yOptionsOf(
      packageWith({
        colors: { light: { "brand-red-vivid": "#f5e0e0" }, dark: {} },
      }),
    );

    expect(options.theme.brand).toBe("brand");
  });
});

describe("a hook of a registry color name on native", () => {
  const { color } = tokens;
  // white on a hook that falls back to the registry's primary, a pair that holds unless the brand's value is read
  const warning = defineBlock("BHT__TestWarning", {
    color: color.onPrimary,
    backgroundColor: hook("color-warning-surface", color.primary),
  });
  const PALE_WARNING = {
    brand: "behive",
    colors: {
      light: { "color-warning-surface": "#f5e0e0" },
      dark: { "color-warning-surface": "#f5e0e0" },
    },
  };

  it("is measured with its fallback, while the web reads the brand's value", () => {
    const file = makePackage({ brand: "brand.native.json", native: true });

    writeFileSync(
      join(dirname(file), "brand.native.json"),
      JSON.stringify(PALE_WARNING),
    );
    const errors = findingsOf(file, warning.definition, "a11y/contrast-text");

    expect(errors.length).toBeGreaterThan(0);
    expect(
      errors.every((finding) => finding.message.endsWith("(on the web)")),
    ).toBe(true);
  });
});

describe("the brand setting is checked before it is read", () => {
  // a folder outside every workspace, for a link that leads out; removed afterwards like the kit's scratch folder
  const outsideDir = mkdtempSync(join(tmpdir(), "a11y-outside-"));

  afterAll(() => rmSync(outsideDir, { recursive: true, force: true }));

  const refused = (
    blocks: Record<string, unknown>,
    files: Record<string, string> = {},
  ) => {
    const file = makePackage(blocks);

    Object.entries(files).forEach(([name, text]) => {
      mkdirSync(dirname(join(dirname(file), name)), { recursive: true });
      writeFileSync(join(dirname(file), name), text);
    });

    return () => a11yOptionsOf(file);
  };

  it("refuses a path that leaves the package and the workspace", () => {
    expect(refused({ brand: "../outside.json" })).toThrow(
      /must be a \.json file inside the workspace/,
    );
  });

  it("refuses a file that is not .json, so no code of the table is ever run", () => {
    expect(
      refused({ brand: "brand.js" }, { "brand.js": "throw new Error('ran')" }),
    ).toThrow(/must be a \.json file/);
  });

  it("refuses a link that leads outside the workspace, even to a valid table", () => {
    const file = makePackage({ brand: "link.json" });
    const outside = join(outsideDir, "t.json");

    writeFileSync(outside, JSON.stringify(PALE));
    symlinkSync(outside, join(dirname(file), "link.json"));
    expect(() => a11yOptionsOf(file)).toThrow(/leads outside the workspace/);
  });

  it("refuses a missing file, naming the generator option", () => {
    expect(refused({ brand: "missing.json" })).toThrow(
      /BRAND_NATIVE_OUT=missing\.json/,
    );
  });

  it("refuses text that is not JSON, and JSON that is not a table", () => {
    expect(refused({ brand: "a.json" }, { "a.json": "{ nope" })).toThrow(
      /not valid JSON/,
    );
    expect(refused({ brand: "a.json" }, { "a.json": "[]" })).toThrow(
      /must be an object/,
    );
  });

  it("refuses an unknown key, a token that is not a color, a value that is not #rrggbb and a bad id", () => {
    const table = (extra: object) =>
      JSON.stringify({ colors: { light: {}, dark: {} }, ...extra });

    expect(
      refused({ brand: "a.json" }, { "a.json": table({ fonts: {} }) }),
    ).toThrow(/unknown key "fonts"/);
    expect(
      refused(
        { brand: "a.json" },
        {
          "a.json": JSON.stringify({
            colors: { light: { "md-sys-shape-corner": "#ffffff" }, dark: {} },
          }),
        },
      ),
    ).toThrow(/md-sys-shape-corner/);
    expect(
      refused(
        { brand: "a.json" },
        {
          "a.json": JSON.stringify({
            colors: { light: { "brand-red-vivid": "red" }, dark: {} },
          }),
        },
      ),
    ).toThrow(/#rrggbb|brand-red-vivid/);
    expect(
      refused({ brand: "a.json" }, { "a.json": table({ brand: "Not An Id" }) }),
    ).toThrow(/not a lower-case id/);
  });

  it("names the file and the key, never the parser's snippet or a rejected value", () => {
    const messageOf = (text: string) => {
      try {
        refused({ brand: "a.json" }, { "a.json": text })();
      } catch (error) {
        return (error as Error).message;
      }

      return "";
    };
    const rejected = "rejected-value-0123456789";

    expect(messageOf(`{ "colors": ${rejected}`)).not.toContain(rejected);
    expect(
      messageOf(
        JSON.stringify({
          colors: { light: { "brand-red-vivid": rejected }, dark: {} },
        }),
      ),
    ).toMatch(/light\.brand-red-vivid/);
    expect(
      messageOf(
        JSON.stringify({
          colors: { light: { "brand-red-vivid": rejected }, dark: {} },
        }),
      ),
    ).not.toContain(rejected);
  });

  it("reads the file its path leads to after its links, so the check and the read see one file", () => {
    const file = makePackage({ brand: "link.json" });
    const dir = dirname(file);

    writeFileSync(join(dir, "real.json"), JSON.stringify(PALE));
    symlinkSync(join(dir, "real.json"), join(dir, "link.json"));
    expect(a11yOptionsOf(file).theme.brand).toBe("behive");
  });

  it("refuses a brand and a theme in one package", () => {
    expect(
      refused({ brand: "a.json", theme: { light: {} } }, { "a.json": "{}" }),
    ).toThrow(/brand.*theme|theme.*brand/);
  });
});

describe("the native module of a block that reads a brand accent", () => {
  const moduleOf = async () =>
    (await renderBlockOutputs(ACCENT_FILE))[
      nativePathFor(ACCENT_FILE)
    ] as string;

  it("records the token of each color property, an accent under its own name and then its fallback's, and keeps the fallback's color as the default", async () => {
    const text = await moduleOf();

    expect(text).toContain("tokens:");
    expect(text).toContain(
      'backgroundColor: ["brand-red-vivid", "md-sys-color-primary"]',
    );
    expect(text).toContain('"root~text": { color: "md-sys-color-on-primary" }');
    expect(text).toContain("#64558f");
  });
});
