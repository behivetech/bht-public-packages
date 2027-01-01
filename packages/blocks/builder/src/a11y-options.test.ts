import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { tokens } from "@behivetech/blocks.core/tokens";
import { afterEach, describe, expect, it } from "vitest";
import { checkA11y } from "./a11y-checks.js";
import { a11yOptionsOf, NO_OPTIONS, type A11yOptions } from "./a11y-options.js";
import type { Finding } from "./a11y-finding.js";
import { BuildError } from "./build-error.js";

const { color } = tokens;
const FILE = "demo.block.ts";

const on = (options: Partial<A11yOptions>): A11yOptions => ({
  ...NO_OPTIONS,
  ...options,
});
const run = (
  definition: object,
  options: Partial<A11yOptions> = {},
): Finding[] => checkA11y("BHT__Demo", definition, FILE, on(options));
const only = (
  id: string,
  definition: object,
  options: Partial<A11yOptions> = {},
): Finding[] => run(definition, options).filter((finding) => finding.id === id);
const paths = (findings: Finding[]): string[] => [
  ...new Set(findings.map((finding) => finding.path)),
];

/** Text on a node that sets no background: the surface it sits on is the package's to declare. */
const text = { color: color.onSurface };
const SURFACE = { surfaces: ["md-sys-color-surface"] };

describe("the surface a package declares", () => {
  it("still warns when a text color has no background and the package declares no surface", () => {
    const [finding] = only("a11y/contrast-unknown", text);

    expect(finding?.level).toBe("warning");
    expect(finding?.message).toContain("no background color");
  });

  it("measures the text against each declared surface, in each scheme, and says nothing when it reads", () => {
    const options = {
      surfaces: ["md-sys-color-background", "md-sys-color-surface-container"],
    };

    expect(only("a11y/contrast-unknown", text, options)).toEqual([]);
    expect(only("a11y/contrast-text", text, options)).toEqual([]);
  });

  it("fails a text color a declared surface swallows, naming the surface", () => {
    const findings = only(
      "a11y/contrast-text",
      { color: color.surfaceContainerHigh },
      SURFACE,
    );

    expect(findings.length).toBeGreaterThan(0);
    expect(findings[0]?.level).toBe("error");
    expect(findings[0]?.message).toContain("--md-sys-color-surface");
  });

  it("reads a transparent background as the surface, or as the root's when the node is a child", () => {
    const transparent = { ...text, backgroundColor: "transparent" };

    expect(only("a11y/contrast-unknown", transparent, SURFACE)).toEqual([]);
    expect(
      only(
        "a11y/contrast-text",
        {
          backgroundColor: color.primary,
          color: color.onPrimary,
          children: { c: { backgroundColor: "transparent" } },
        },
        SURFACE,
      ),
    ).toEqual([]);
    expect(only("a11y/contrast-unknown", transparent)[0]?.message).toContain(
      "no background color",
    );
  });

  it("measures a translucent background over each surface, and warns when there is none to measure it over", () => {
    const tint = {
      color: color.onSurface,
      backgroundColor: "rgba(72, 187, 120, 0.15)",
    };

    expect(only("a11y/contrast-unknown", tint, SURFACE)).toEqual([]);
    expect(only("a11y/contrast-text", tint, SURFACE)).toEqual([]);
    expect(only("a11y/contrast-unknown", tint)[0]?.message).toContain(
      "translucent",
    );
    expect(
      only(
        "a11y/contrast-text",
        { color: "#48bb78", backgroundColor: "rgba(72, 187, 120, 0.15)" },
        SURFACE,
      )[0]?.message,
    ).toContain("over --md-sys-color-surface");
  });

  it("still warns for a background it cannot measure, whatever the surface", () => {
    expect(
      only(
        "a11y/contrast-unknown",
        { ...text, backgroundColor: "rgb(0, 0, 0)" },
        SURFACE,
      ),
    ).toHaveLength(1);
    expect(
      only(
        "a11y/contrast-unknown",
        { ...text, web: { background: "var(--x)" } },
        SURFACE,
      )[0]?.message,
    ).toContain("set in web");
  });

  it("measures the focus ring outside a node against the declared surface, and inside against the background behind it", () => {
    const ring = {
      a11y: { role: "button" },
      minHeight: 44,
      minWidth: 44,
      states: {
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.surfaceContainerHigh,
        },
      },
    };

    expect(only("a11y/contrast-focus", ring, SURFACE).length).toBeGreaterThan(
      0,
    );
    expect(
      only("a11y/contrast-focus", ring, {
        surfaces: ["md-sys-color-inverse-surface"],
      }),
    ).toEqual([]);
    expect(
      only(
        "a11y/contrast-focus",
        {
          ...ring,
          backgroundColor: "transparent",
          states: {
            focusVisible: {
              ...ring.states.focusVisible,
              outlineOffset: -3,
            },
          },
        },
        SURFACE,
      ).length,
    ).toBeGreaterThan(0);
  });
});

describe("colors written in web, per platform", () => {
  const root = { color: color.onSurface, backgroundColor: color.surface };

  it("measures a token written in web, so a failing pair is an error", () => {
    expect(
      only("a11y/contrast-text", {
        backgroundColor: color.primary,
        web: { color: color.primary },
      }).length,
    ).toBeGreaterThan(0);
  });

  it("reads inherit, none and transparent in web as the next node's color", () => {
    expect(
      run({
        ...root,
        children: { c: { web: { color: "inherit", background: "none" } } },
      }).filter((finding) => finding.id.startsWith("a11y/contrast")),
    ).toEqual([]);
  });

  it("lets the web's see-through background win on the web and the style's color count on native", () => {
    const definition = {
      ...root,
      children: {
        c: {
          backgroundColor: color.primary,
          color: color.onPrimary,
          web: { background: "transparent" },
        },
      },
    };
    const findings = only("a11y/contrast-text", definition);

    expect(findings.length).toBeGreaterThan(0);
    expect(
      findings.every((finding) => finding.message.endsWith("(on the web)")),
    ).toBe(true);
    expect(findings[0]?.message).toContain("--md-sys-color-surface");
    // a web-only package is read for the web alone, so the same node fails there too
    expect(
      only("a11y/contrast-text", definition, { native: false }).length,
    ).toBeGreaterThan(0);
  });

  it("lets web's inherit win on the web, and measures the style's color on native", () => {
    const findings = only("a11y/contrast-text", {
      ...root,
      children: {
        c: {
          backgroundColor: color.surface,
          color: color.surface,
          web: { color: "inherit" },
        },
      },
    });

    expect(findings.length).toBeGreaterThan(0);
    expect(
      findings.every((finding) => finding.message.endsWith("(on native)")),
    ).toBe(true);
  });

  it("warns for a color inherited all the way up with no node setting one, never takes it for no text", () => {
    const findings = only("a11y/contrast-unknown", {
      children: {
        c: { backgroundColor: color.primary, web: { color: "inherit" } },
      },
    });

    expect(findings).toHaveLength(1);
    expect(findings[0]?.message).toContain("inherited");
  });

  it("does not check a child that has no source of its own, and its see-through value reads as the root's", () => {
    // the style's color would fail on the child's own background; the web's inherit reads as the root's, which passes
    expect(
      only(
        "a11y/contrast-text",
        {
          ...root,
          children: {
            c: {
              backgroundColor: color.surface,
              color: color.surface,
              web: { color: "inherit" },
            },
          },
        },
        { native: false },
      ),
    ).toEqual([]);
  });
});

describe("graphic, notText, webComponent and elementRole", () => {
  const tint = {
    backgroundColor: color.primary,
    web: { color: color.primary },
  };

  it("skips the contrast of a node declared notText, and only that node", () => {
    expect(
      only("a11y/contrast-text", tint, { notText: ["BHT__Demo"] }),
    ).toEqual([]);
    expect(
      paths(
        only(
          "a11y/contrast-text",
          {
            ...tint,
            children: {
              c: { color: color.primary, backgroundColor: color.primary },
            },
          },
          { notText: ["BHT__Demo"] },
        ),
      ),
    ).toEqual(["BHT__Demo.children.c"]);
  });

  it("holds a graphic to 3:1, not to the text minimum", () => {
    const icon = (hex: string) => ({
      children: { icon: { color: hex, backgroundColor: color.surface } },
    });
    const options = { graphic: ["BHT__Demo.children.icon"] };

    expect(only("a11y/contrast-text", icon("#767676"), options)).toEqual([]);
    expect(only("a11y/contrast-text", icon("#767676"))).toHaveLength(2);
    expect(
      only("a11y/contrast-text", icon("#c0c0c0"), options)[0]?.message,
    ).toContain("for a graphic (WCAG 1.4.11)");
  });

  it("fails the build of a declaration that names a node the block does not have, never a node of another block", () => {
    expect(() => run(tint, { notText: ["BHT__Demo.children.gone"] })).toThrow(
      BuildError,
    );
    expect(() =>
      run(tint, { webComponent: ["BHT__Demo.children.gone"] }),
    ).toThrow("names no node of BHT__Demo");
    expect(() => run(tint, { graphic: ["BHT__Demo.children.gone"] })).toThrow(
      BuildError,
    );
    expect(() =>
      run(tint, { elementRole: ["BHT__Demo.variants.gone"] }),
    ).toThrow(BuildError);
    expect(() =>
      run(tint, { notText: ["BHT__DemoTwo.children.c"] }),
    ).not.toThrow();
  });

  it("does not ask the web half of focus and size of a node another component renders", () => {
    const control = {
      children: {
        go: {
          a11y: { role: "button" },
          native: {
            minHeight: 44,
            minWidth: 44,
            states: { focusVisible: { opacity: 0.6 } },
          },
        },
      },
    };
    const web = (options: Partial<A11yOptions>) =>
      run(control, options).filter((finding) =>
        /focus-visible|target-size/.test(finding.id),
      );

    expect(web({}).length).toBeGreaterThan(0);
    expect(web({ webComponent: ["BHT__Demo.children.go"] })).toEqual([]);
  });
});

describe("a11y/role-missing", () => {
  const hover = {
    states: { hover: { opacity: 0.9 } },
    children: { c: { states: { hover: { opacity: 0.9 } } } },
    variants: { v: { states: { hover: { opacity: 0.9 } } } },
  };

  it("is asked of a package that ships native, where no element gives the role", () => {
    expect(only("a11y/role-missing", hover)).toHaveLength(3);
  });

  it("is asked of a web-only package for each node it does not list as elementRole", () => {
    expect(only("a11y/role-missing", hover, { native: false })).toHaveLength(3);
    expect(
      paths(
        only("a11y/role-missing", hover, {
          native: false,
          elementRole: ["BHT__Demo", "BHT__Demo.variants.v"],
        }),
      ),
    ).toEqual(["BHT__Demo.children.c"]);
  });
});

describe("a11yOptionsOf", () => {
  const made: string[] = [];
  const packageWith = (blocks: unknown, files: string[] = []): string => {
    const dir = mkdtempSync(join(tmpdir(), "a11y-options-"));

    made.push(dir);
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "package.json"), JSON.stringify({ blocks }));
    files.forEach((name, at) =>
      writeFileSync(
        join(dir, `b${at}.block.ts`),
        `export const b = defineBlock("${name}", {});`,
      ),
    );

    return join(dir, "src", "demo.block.ts");
  };

  afterEach(() => {
    made
      .splice(0)
      .forEach((dir) => rmSync(dir, { recursive: true, force: true }));
  });

  it("reads every key, and names a role as its custom property", () => {
    expect(
      a11yOptionsOf(
        packageWith(
          {
            native: false,
            a11y: {
              surface: ["surface", "md-sys-color-background"],
              graphic: ["BHT__A.children.i"],
              notText: ["BHT__A"],
              webComponent: ["BHT__A.children.b"],
              elementRole: ["BHT__B"],
            },
          },
          ["BHT__A", "BHT__B"],
        ),
      ),
    ).toEqual({
      native: false,
      surfaces: ["md-sys-color-surface", "md-sys-color-background"],
      graphic: ["BHT__A.children.i"],
      notText: ["BHT__A"],
      webComponent: ["BHT__A.children.b"],
      elementRole: ["BHT__B"],
      // the two a11y-declared.test.ts covers: nothing declared
      nativeAnnounced: [],
      // no `blocks.theme`: the registry's own token values
      theme: NO_OPTIONS.theme,
      declared: {},
    });
    expect(
      a11yOptionsOf(packageWith({ a11y: { surface: "surface" } })).surfaces,
    ).toEqual(["md-sys-color-surface"]);
    expect(a11yOptionsOf(packageWith(undefined))).toEqual(NO_OPTIONS);
  });

  it("refuses a path that names a block the package does not define", () => {
    expect(() =>
      a11yOptionsOf(
        packageWith({ a11y: { notText: ["BHT__Gone.children.x"] } }, [
          "BHT__A",
        ]),
      ),
    ).toThrow("no block of this package is called BHT__Gone");
  });

  it("finds the blocks of a package that keeps each beside its component, in subfolders, but not in node_modules", () => {
    const paths = ["BHT__Nested.children.x", "BHT__Dep.children.x"];
    const file = packageWith({ a11y: { notText: paths } });
    const dir = join(file, "..", "..");

    mkdirSync(join(dir, "src", "atoms", "nested"), { recursive: true });
    writeFileSync(
      join(dir, "src", "atoms", "nested", "nested.block.ts"),
      'export const nested = defineBlock("BHT__Nested", {});',
    );
    mkdirSync(join(dir, "node_modules", "dep"), { recursive: true });
    writeFileSync(
      join(dir, "node_modules", "dep", "dep.block.ts"),
      'export const dep = defineBlock("BHT__Dep", {});',
    );

    expect(() => a11yOptionsOf(file)).toThrow(
      "no block of this package is called BHT__Dep (its blocks: BHT__Nested)",
    );
  });

  it.each([
    "node_modules",
    "build",
    "coverage",
    "ios",
    "android",
    "dist",
    ".cache",
    "__fixtures__",
    "fixtures",
    "__mocks__",
    "__tests__",
  ])("does not count a block kept in a %s folder", (folder) => {
    const file = packageWith({
      a11y: { notText: ["BHT__Kept.children.x", "BHT__Other.children.x"] },
    });
    const dir = join(file, "..", "..");

    mkdirSync(join(dir, "src", "kept"), { recursive: true });
    writeFileSync(
      join(dir, "src", "kept", "kept.block.ts"),
      'export const kept = defineBlock("BHT__Kept", {});',
    );
    // the package's own output and native projects are skipped at its root, the rest anywhere
    const home = ["build", "ios", "android"].includes(folder)
      ? [dir, folder]
      : [dir, "src", "deep", folder];

    mkdirSync(join(...home), { recursive: true });
    writeFileSync(
      join(...home, "other.block.ts"),
      'export const other = defineBlock("BHT__Other", {});',
    );

    expect(() => a11yOptionsOf(file)).toThrow(
      "no block of this package is called BHT__Other (its blocks: BHT__Kept)",
    );
  });

  it("counts a block in src/build, a component's folder, but not one in the package's own build folder", () => {
    const file = packageWith({
      a11y: { notText: ["BHT__Status.children.x", "BHT__Output.children.x"] },
    });
    const dir = join(file, "..", "..");

    mkdirSync(join(dir, "src", "build"), { recursive: true });
    writeFileSync(
      join(dir, "src", "build", "status.block.ts"),
      'export const status = defineBlock("BHT__Status", {});',
    );
    mkdirSync(join(dir, "build"), { recursive: true });
    writeFileSync(
      join(dir, "build", "output.block.ts"),
      'export const output = defineBlock("BHT__Output", {});',
    );

    expect(() => a11yOptionsOf(file)).toThrow(
      "no block of this package is called BHT__Output (its blocks: BHT__Status)",
    );
  });

  it("refuses a surface that is not a color token, an unknown key and a wrong shape, naming the problem", () => {
    const bad = (a11y: unknown) => () => a11yOptionsOf(packageWith({ a11y }));

    expect(bad({ surface: ["nope"] })).toThrow("not a color token");
    expect(bad({ surfaces: [] })).toThrow("unknown key surfaces");
    expect(bad({ notText: [1] })).toThrow("list of texts");
    expect(bad([])).toThrow("must be an object");
  });
});
