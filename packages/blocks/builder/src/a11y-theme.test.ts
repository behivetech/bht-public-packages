import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@behivetech/blocks.core/tokens";
import { describe, expect, it } from "vitest";
import { checkA11y } from "./a11y-checks.js";
import { colorOf } from "./a11y-color.js";
import { NO_OPTIONS, a11yOptionsOf } from "./a11y-options.js";
import { findingsOf, makePackage } from "./__fixtures__/theme-test-kit.js";
import { BuildError } from "./build-error.js";
import {
  testBanner,
  testBannerInverse,
} from "./__fixtures__/theme/test-banner.block.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const BANNER_FILE = join(HERE, "__fixtures__/theme/test-banner.block.ts");
const { color } = tokens;

describe("a package that declares a theme", () => {
  const options = a11yOptionsOf(BANNER_FILE);
  const banner = (block: { name: string; definition: unknown }) =>
    checkA11y(block.name, block.definition, BANNER_FILE, options);

  it("passes a banner the declared colors make white on #ab3600 in light and black on #ff5f1f in dark", () => {
    expect(banner(testBanner)).toEqual([]);
  });

  it("finds the same block failing at the registry's values without the theme", () => {
    const plain = checkA11y(
      testBanner.name,
      testBanner.definition,
      BANNER_FILE,
      { ...NO_OPTIONS, surfaces: options.surfaces },
    );

    expect(plain.some((finding) => finding.id === "a11y/contrast-text")).toBe(
      true,
    );
  });

  it("fails a pair that does not hold in the app, naming the declared values in each scheme", () => {
    const errors = banner(testBannerInverse).filter(
      (finding) => finding.id === "a11y/contrast-text",
    );
    const text = errors.map((finding) => finding.message).join("\n");

    expect(errors.map((finding) => finding.level)).toEqual(["error", "error"]);
    expect(text).toContain("--color-warning-text (#ff5f1f)");
    expect(text).toContain("--color-warning-surface (#ab3600)");
    expect(text).toContain("light scheme");
    expect(text).toContain("--color-warning-text (#ab3600)");
    expect(text).toContain("--color-warning-surface (#ff5f1f)");
    expect(text).toContain("dark scheme");
  });

  it("holds each scheme's own values, the declared over the registry's, and the registry's for the rest", () => {
    expect(options.theme.light["md-sys-color-surface"]).toBe("#fffbff");
    expect(options.theme.dark["md-sys-color-surface"]).toBe("#17101f");
    expect(options.theme.light["md-sys-color-primary"]).toBe("#64558f");
  });

  it("resolves a hook that names a declared token to the declared value, and to its fallback otherwise", () => {
    const file = makePackage({
      theme: { light: { "color-info-surface": "#000000" } },
      a11y: { surface: "surface" },
    });
    const hooked = (name: string) => ({
      color: color.onSurface,
      backgroundColor: { name, fallback: color.surfaceContainerHigh },
    });
    const declared = findingsOf(
      file,
      hooked("color-info-surface"),
      "a11y/contrast-text",
    );
    const fallback = findingsOf(
      file,
      hooked("color-other"),
      "a11y/contrast-text",
    );

    expect(declared.map((finding) => finding.message).join()).toContain(
      "#000000",
    );
    expect(fallback).toEqual([]);
  });

  it("resolves a hook whose fallback is a hook that names a declared token", () => {
    const file = makePackage({
      theme: { light: { "color-info-surface": "#123456" } },
    });
    const nested = {
      name: "color-other",
      fallback: {
        name: "color-info-surface",
        fallback: color.surfaceContainerHigh,
      },
    };
    const messages = findingsOf(
      file,
      { color: color.onSurface, backgroundColor: nested },
      "a11y/contrast-text",
    )
      .map((finding) => finding.message)
      .join("\n");

    expect(messages).toContain("#123456");
  });

  it("uses a hook's declared value in the scheme that declares it and its fallback in the other", () => {
    const file = makePackage({
      theme: { light: { "color-info-surface": "#000000" } },
    });
    const definition = {
      color: color.onSurface,
      backgroundColor: {
        name: "color-info-surface",
        fallback: color.surfaceContainerHigh,
      },
    };
    const messages = findingsOf(file, definition, "a11y/contrast-text")
      .map((finding) => finding.message)
      .join("\n");

    expect(messages).toContain("light scheme");
    expect(messages).not.toContain("dark scheme");
  });

  it("reports a web-only package's findings with no platform tag", () => {
    const file = makePackage({
      theme: { light: { "md-sys-color-surface": "#000000" } },
    });
    const errors = findingsOf(
      file,
      { color: color.onSurface, backgroundColor: color.surface },
      "a11y/contrast-text",
    );

    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((one) => one.message.includes("(on "))).toBe(false);
  });

  it("fails a focus ring on the web with the declared values", () => {
    const file = makePackage({
      theme: { light: { "md-sys-color-surface-container-high": "#ffffff" } },
      a11y: { surface: "surface" },
    });
    const errors = findingsOf(
      file,
      {
        a11y: { role: "button" },
        color: color.onSurface,
        backgroundColor: color.surface,
        minHeight: "2.75rem",
        minWidth: "2.75rem",
        states: {
          focusVisible: {
            outlineWidth: 2,
            outlineStyle: "solid",
            outlineColor: color.surfaceContainerHigh,
          },
        },
      },
      "a11y/contrast-focus",
    );

    expect(errors.some((one) => one.message.includes("#ffffff"))).toBe(true);
  });

  it("reports one finding, untagged, when native and the web agree", () => {
    const file = makePackage({
      native: true,
      theme: { light: { "md-sys-color-primary": "#000000" } },
    });
    const errors = findingsOf(
      file,
      { color: color.onSurface, backgroundColor: color.onSurface },
      "a11y/contrast-text",
    );

    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((one) => one.message.includes("(on "))).toBe(false);
  });

  it("still warns for a color it cannot measure, never a silent pass", () => {
    const file = makePackage({
      theme: { light: { "md-sys-color-surface": "#ffffff" } },
    });
    const unknown = findingsOf(
      file,
      { color: color.onSurface, web: { backgroundColor: "var(--x)" } },
      "a11y/contrast-unknown",
    );

    expect(unknown.length).toBeGreaterThan(0);
  });
});

describe("a package that declares no theme", () => {
  it("is measured with the registry's values as before", () => {
    const file = makePackage({});
    const definition = {
      color: color.onSurface,
      backgroundColor: color.surface,
    };

    expect(a11yOptionsOf(file).theme).toBe(NO_OPTIONS.theme);
    expect(findingsOf(file, definition)).toEqual(
      checkA11y("BHT__Demo", definition, file, NO_OPTIONS),
    );
  });
});

describe("a theme that is not valid", () => {
  const read = (theme: unknown) => () => a11yOptionsOf(makePackage({ theme }));

  it("fails for a key that is not a color token of the registry, naming the key", () => {
    expect(read({ light: { "demo-fg": "#000000" } })).toThrow(BuildError);
    expect(read({ light: { "demo-fg": "#000000" } })).toThrow(/"demo-fg"/);
    expect(read({ dark: { "md-sys-typescale-body-font": "#000000" } })).toThrow(
      /md-sys-typescale-body-font/,
    );
    expect(read({ light: { "--md-sys-color-primary": "#000000" } })).toThrow(
      /--md-sys-color-primary/,
    );
  });

  it("fails for a value that is not a #rrggbb color, naming the key", () => {
    for (const value of ["#fff", "red", "rgb(0, 0, 0)", "#00000080", 3, null]) {
      expect(read({ light: { "md-sys-color-primary": value } })).toThrow(
        /light\.md-sys-color-primary/,
      );
    }
  });

  it("fails for a theme or a scheme that is not an object, or a key that is not light or dark", () => {
    expect(read("brand.scss")).toThrow(/must be an object/);
    expect(read(["light"])).toThrow(/must be an object/);
    expect(read({ light: ["x"] })).toThrow(/"light" must be an object/);
    expect(read({ light: {}, dim: {} })).toThrow(/"dim"/);
  });

  it("fails for a null scheme, and treats an empty theme as no theme", () => {
    expect(read({ light: null })).toThrow(/"light" must be an object/);
    expect(a11yOptionsOf(makePackage({ theme: {} })).theme).toBe(
      NO_OPTIONS.theme,
    );
    expect(
      a11yOptionsOf(makePackage({ theme: { light: {}, dark: {} } })).theme,
    ).toBe(NO_OPTIONS.theme);
  });

  it("accepts a token the registry has as a translucent color, and an uppercase hex", () => {
    const options = a11yOptionsOf(
      makePackage({
        theme: {
          light: { "color-warning-surface": "#AB3600" },
          dark: {},
        },
      }),
    );

    expect(options.theme.light["color-warning-surface"]).toBe("#ab3600");
  });
});

describe("native", () => {
  const sheetTheme = {
    light: {
      "md-sys-color-surface-container-high": "#000000",
      "color-warning": "#000000",
      "color-warning-surface": "#ffffff",
    },
    dark: {
      "md-sys-color-surface-container-high": "#ffffff",
      "color-warning": "#ffffff",
      "color-warning-surface": "#000000",
    },
  };
  const file = makePackage({
    native: true,
    theme: sheetTheme,
    a11y: { surface: "surface" },
  });

  it("measures contrast with the registry's values, never the theme's", () => {
    const errors = findingsOf(
      file,
      { color: color.warning, backgroundColor: color.warningSurface },
      "a11y/contrast-text",
    );

    expect(errors.length).toBeGreaterThan(0);
    expect(errors.every((one) => one.message.endsWith("(on native)"))).toBe(
      true,
    );
  });

  it("measures the focus ring on native with the registry's values: it passes on the web and fails on native", () => {
    const errors = findingsOf(
      file,
      {
        a11y: { role: "button" },
        color: color.onSurface,
        backgroundColor: color.surface,
        minHeight: "2.75rem",
        minWidth: "2.75rem",
        states: {
          focusVisible: {
            outlineWidth: 2,
            outlineStyle: "solid",
            outlineColor: color.surfaceContainerHigh,
          },
        },
      },
      "a11y/contrast-focus",
    );

    expect(errors.length).toBeGreaterThan(0);
    expect(errors.every((one) => one.message.endsWith("(on native)"))).toBe(
      true,
    );
  });
});

describe("the color reader", () => {
  const over = { kind: "color", hex: "#ffffff", name: "surface" } as const;

  it("reads no color literal longer than 256 characters", () => {
    expect(
      colorOf(`rgba(1,1,1,0.${"5".repeat(250)})`, "light", over).kind,
    ).toBe("unknown");
    expect(colorOf(`#${"a".repeat(256)}`, "light").kind).toBe("unknown");
    expect(colorOf(`rgba(1,1,1,${"1".repeat(244)}x)`, "light", over).kind).toBe(
      "unknown",
    );
  });

  it("reads rgba() with the alpha written .5 or 0.5", () => {
    expect(colorOf("rgba(1, 1, 1, .5)", "light", over).kind).toBe("color");
    expect(colorOf("rgba(1, 1, 1, 0.5)", "light", over).kind).toBe("color");
  });
});
