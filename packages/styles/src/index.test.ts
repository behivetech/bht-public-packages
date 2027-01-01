import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  combineStylesheets,
  declaredStyledPackages,
  readStylesheets,
  sortByCategory,
} from "./index.ts";

let dirs: string[] = [];

/** A fake package folder whose devDependencies are fake styled packages with CSS built. */
const fixture = (packages: Record<string, string | null>): string => {
  const dir = mkdtempSync(join(tmpdir(), "styles-"));
  dirs.push(dir);
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({
      devDependencies: Object.fromEntries(
        Object.keys(packages).map((name) => [name, "workspace:*"]),
      ),
    }),
  );

  Object.entries(packages).forEach(([name, css]) => {
    const pkg = join(dir, "node_modules", name);
    mkdirSync(join(pkg, "dist"), { recursive: true });
    writeFileSync(
      join(pkg, "package.json"),
      JSON.stringify({
        name,
        exports: { "./styles.css": "./dist/index.css" },
      }),
    );
    writeFileSync(join(pkg, "card.module.scss"), "");
    if (css !== null) writeFileSync(join(pkg, "dist", "index.css"), css);
  });

  return dir;
};

afterEach(() => {
  dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true }));
  dirs = [];
});

describe("sortByCategory", () => {
  it("orders icons, atoms, molecules, organisms, templates, then by name", () => {
    expect(
      sortByCategory([
        "@behivetech/templates.page",
        "@behivetech/atoms.tabs",
        "@behivetech/organisms.gallery",
        "@behivetech/icons.base",
        "@behivetech/atoms.badge",
        "@behivetech/molecules.qr-card",
      ]),
    ).toEqual([
      "@behivetech/icons.base",
      "@behivetech/atoms.badge",
      "@behivetech/atoms.tabs",
      "@behivetech/molecules.qr-card",
      "@behivetech/organisms.gallery",
      "@behivetech/templates.page",
    ]);
  });

  it("refuses a package whose category it does not know, naming it", () => {
    expect(() => sortByCategory(["@behivetech/widgets.thing"])).toThrow(
      /widgets\.thing/,
    );
  });
});

describe("combineStylesheets", () => {
  it("contains every package's CSS and parses", () => {
    const dir = fixture({
      "@behivetech/atoms.card": ".BHT__Card { color: red; }",
      "@behivetech/organisms.gallery": ".BHT__Gallery { color: blue; }",
    });
    const css = combineStylesheets(readStylesheets(dir));

    expect(css).toContain(".BHT__Card { color: red; }");
    expect(css).toContain(".BHT__Gallery { color: blue; }");
    expect(css.indexOf("BHT__Card")).toBeLessThan(css.indexOf("BHT__Gallery"));
  });

  it("leads with one @charset and drops the per-package ones", () => {
    const dir = fixture({
      "@behivetech/atoms.card": '@charset "UTF-8";\n.a { color: red; }',
      "@behivetech/organisms.gallery": '@charset "UTF-8";\n.b { color: blue; }',
    });
    const css = combineStylesheets(readStylesheets(dir));

    expect(css.startsWith('@charset "UTF-8";\n')).toBe(true);
    expect(css.match(/@charset/g)).toHaveLength(1);
  });

  it("fails on a torn stylesheet", () => {
    const dir = fixture({
      "@behivetech/atoms.card": ".BHT__Card { color: red; }};}",
    });

    expect(() => combineStylesheets(readStylesheets(dir))).toThrow();
  });
});

describe("readStylesheets", () => {
  it("names a package that has not been built", () => {
    const dir = fixture({ "@behivetech/atoms.card": null });

    expect(() => readStylesheets(dir)).toThrow(
      /atoms\.card has no built stylesheet/,
    );
  });

  it("reads devDependencies and dependencies alike", () => {
    const dir = fixture({ "@behivetech/atoms.card": ".a { color: red; }" });
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({
        dependencies: { "@behivetech/atoms.card": "workspace:*" },
      }),
    );

    expect(declaredStyledPackages(dir)).toEqual(["@behivetech/atoms.card"]);
  });

  it("skips dependencies that carry no stylesheet", () => {
    const dir = fixture({ "@behivetech/atoms.card": ".a { color: red; }" });
    const config = join(dir, "node_modules", "@behivetech", "eslint-config");
    mkdirSync(config, { recursive: true });
    writeFileSync(
      join(config, "package.json"),
      JSON.stringify({ exports: {} }),
    );
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({
        devDependencies: {
          "@behivetech/atoms.card": "workspace:*",
          "@behivetech/eslint-config": "workspace:*",
        },
      }),
    );

    expect(readStylesheets(dir).map((sheet) => sheet.name)).toEqual([
      "@behivetech/atoms.card",
    ]);
  });
});
