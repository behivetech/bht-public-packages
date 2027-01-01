import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import {
  buildBlockFile,
  cssPathFor,
  findBlockFiles,
  findOrphanedOutputs,
  isBlockFileCurrent,
  nativePathFor,
  renderBlockFile,
  renderBlockOutputs,
  staleOutputs,
  webPathFor,
} from "./build-file.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const EXPECTED = join(HERE, "__fixtures__/expected");
const HEADER = /^\/\*[\s\S]*?\*\/\n\n/;
const scratch = mkdtempSync(join(tmpdir(), "block-builder-"));
writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const BLOCK = `export const demo = { name: "BHT__Demo", definition: { opacity: 1, children: { label: { opacity: 0.5 } } } };\n`;

describe("the worked examples", () => {
  it.each(["button", "card-fixture"])(
    "%s builds to the expected CSS, byte for byte after the header",
    async (name) => {
      const expected = readFileSync(join(EXPECTED, `${name}.css.txt`), "utf8");
      const built = await renderBlockFile(
        join(HERE, `__fixtures__/${name}.block.ts`),
      );

      expect(built.replace(HEADER, "")).toBe(expected.replace(HEADER, ""));
      expect(built).toMatch(/^\/\* GENERATED from /);
    },
  );
});

describe("writing", () => {
  it("writes <name>.block.css beside <name>.block.ts, and leaves the file alone when nothing changed", async () => {
    const file = join(scratch, "demo.block.ts");

    writeFileSync(file, BLOCK);
    expect(cssPathFor(file)).toBe(join(scratch, "demo.block.css"));
    expect(await buildBlockFile(file)).toBe("written");
    expect(readFileSync(cssPathFor(file), "utf8")).toContain(
      ".BHT__Demo__label {\n  opacity: 0.5;\n}",
    );
    expect(await buildBlockFile(file)).toBe("unchanged");
    expect(await isBlockFileCurrent(file)).toBe(true);
  });

  it("finds block files, skipping dependencies, build output and fixtures", async () => {
    const root = join(scratch, "find");

    ["a", "node_modules/x", "dist", "__fixtures__"].forEach((dir) => {
      mkdirSync(join(root, dir), { recursive: true });
      writeFileSync(join(root, dir, "t.block.ts"), BLOCK);
    });
    writeFileSync(join(root, "a", "not-a-block.ts"), BLOCK);

    expect(await findBlockFiles(root)).toEqual([join(root, "a", "t.block.ts")]);
  });

  it("writes the rules once when a block is exported by name and as the default", async () => {
    const file = join(scratch, "twice.block.ts");

    writeFileSync(
      file,
      `const demo = { name: "BHT__Twice", definition: { opacity: 1 } };\nexport { demo };\nexport default demo;\n`,
    );

    const css = await renderBlockFile(file);

    expect(css.match(/\.BHT__Twice \{/g)).toHaveLength(1);
  });

  it("finds a .block.css with no .block.ts beside it, and skips the same folders as the search", async () => {
    const root = join(scratch, "orphans");

    ["a", "dist", "__fixtures__", ".hidden"].forEach((dir) => {
      mkdirSync(join(root, dir), { recursive: true });
      writeFileSync(join(root, dir, "gone.block.css"), "/* x */\n");
    });
    writeFileSync(join(root, "a", "kept.block.css"), "/* x */\n");
    writeFileSync(join(root, "a", "kept.block.ts"), BLOCK);

    expect(await findOrphanedOutputs(root)).toEqual([
      join(root, "a", "gone.block.css"),
    ]);
  });

  it("names the file in the error of a block with an unsafe selector", async () => {
    const file = join(scratch, "broken.block.ts");

    writeFileSync(
      file,
      `export const demo = { name: "BHT__Broken", definition: { web: { "&, body": { color: "red" } } } };\n`,
    );

    await expect(renderBlockFile(file)).rejects.toThrow(
      /broken\.block\.ts: BHT__Broken\.web\.&, body: /,
    );
  });

  it("fails for a file that exports no block, naming the file", async () => {
    const file = join(scratch, "empty.block.ts");

    writeFileSync(file, "export const x = 1;\n");

    await expect(renderBlockFile(file)).rejects.toThrow(
      /empty\.block\.ts: \(file\): exports no block/,
    );
  });
});

describe("a web-only package", () => {
  const webOnly = mkdtempSync(join(scratch, "web-only-"));

  writeFileSync(
    join(webOnly, "package.json"),
    '{"type":"module","blocks":{"native":false}}\n',
  );
  const file = join(webOnly, "demo.block.ts");

  writeFileSync(file, BLOCK);

  it('writes the CSS and the web module and no native module when its package.json says "blocks": { "native": false }', async () => {
    expect(Object.keys(await renderBlockOutputs(file))).toEqual([
      cssPathFor(file),
      webPathFor(file),
    ]);
    await buildBlockFile(file);
    expect(await staleOutputs(file)).toEqual([]);
  });

  it("calls a native module in it an unwanted output, and finds none for a package that ships native", async () => {
    writeFileSync(nativePathFor(file), "export {};\n");
    expect(await findOrphanedOutputs(webOnly)).toEqual([nativePathFor(file)]);
    expect(
      Object.keys(await renderBlockOutputs(join(scratch, "demo.block.ts"))),
    ).toContain(nativePathFor(join(scratch, "demo.block.ts")));
  });
});

describe("an override block for the `styles` prop", () => {
  it("builds to class rules, with the same selector shapes as any block, so the web never gets an inline style", async () => {
    const file = join(scratch, "override.block.ts");

    writeFileSync(
      file,
      `export const brand = { name: "Brand", definition: { opacity: 0.9, children: { label: { opacity: 0.5 } }, variants: { primary: { opacity: 0.8, children: { label: { opacity: 0.4 } } } } } };\n`,
    );
    const css = await renderBlockFile(file);

    expect(css).toContain(".Brand {");
    expect(css).toContain(".Brand__label {");
    expect(css).toContain(".Brand--primary.Brand {");
    expect(css).toContain(".Brand--primary .Brand__label {");
  });
});

describe("the cascade layer", () => {
  const repo = mkdtempSync(join(scratch, "repo-"));

  writeFileSync(join(repo, "pnpm-workspace.yaml"), "packages: []\n");
  // the repo root names the folders in a layer, as this repo's root package.json does for the component packages
  writeFileSync(
    join(repo, "package.json"),
    JSON.stringify({
      blocks: {
        layers: {
          bht: [
            "packages/atoms/*",
            "packages/utils/*",
            "!packages/utils/get-class-name",
          ],
        },
      },
    }),
  );
  let count = 0;
  const block = (where: string, config?: string, root = repo): string => {
    count += 1;
    const dir = join(root, where, `pkg-${count}`);

    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "package.json"),
      `{"type":"module"${config === undefined ? "" : `,"blocks":${config}`}}\n`,
    );
    writeFileSync(join(dir, "demo.block.ts"), BLOCK);

    return join(dir, "demo.block.ts");
  };
  const cssOf = (outputs: Record<string, string>): string =>
    Object.entries(outputs).find(([path]) => path.endsWith(".css"))?.[1] ?? "";

  it("writes every block of a folder the root puts in a layer inside it (`@layer bht`), with nothing set in the package, so an unlayered override beats it", async () => {
    const css = await renderBlockFile(block("packages/atoms"));

    expect(css).toMatch(/^\/\* GENERATED[^\n]*\n\n@layer bht \{\n/);
    expect(css.trimEnd().endsWith("}")).toBe(true);
    expect(css).toContain(".BHT__Demo");
    expect(css.match(/@layer/g)).toHaveLength(1);
  });

  it("layers the folders the root names and no other: not one a `!` glob leaves out, a local package or an app", async () => {
    for (const where of ["packages/atoms", "packages/utils"]) {
      expect(await renderBlockFile(block(where)), where).toContain(
        "@layer bht {",
      );
    }
    for (const where of [
      "packages/blocks",
      "packages/utils/get-class-name",
      "packages-local/platform",
      "packages-local/tooling",
      "apps/site",
    ]) {
      expect(await renderBlockFile(block(where)), where).not.toContain(
        "@layer",
      );
    }
  });

  it("leaves a block anywhere else unlayered, and the native module alone", async () => {
    const plain = await renderBlockOutputs(block("apps/site"));
    const inLayer = await renderBlockOutputs(block("packages/atoms"));
    const native = (outputs: Record<string, string>): string =>
      Object.entries(outputs).find(([path]) =>
        path.endsWith(".native.ts"),
      )?.[1] ?? "";
    const rules = (css: string): string[] =>
      css
        .replace(/\/\*.*?\*\//s, "")
        .replace(/@layer \w+ \{(.*)\}\s*$/s, "$1")
        .replace(/\s+/g, " ")
        .trim()
        .split(/(?<=\}) /);

    expect(cssOf(plain)).not.toContain("@layer");
    expect(native(inLayer)).toBe(native(plain));
    expect(rules(cssOf(inLayer))).toEqual(rules(cssOf(plain)));
  });

  it('lets a package opt out with "layer": false, or name another layer', async () => {
    expect(
      await renderBlockFile(block("packages/atoms", '{"layer":false}')),
    ).not.toContain("@layer");
    expect(
      await renderBlockFile(block("packages/atoms", '{"layer":"ui.base"}')),
    ).toContain("@layer ui.base {");
    expect(
      await renderBlockFile(block("apps/site", '{"layer":"ui"}')),
    ).toContain("@layer ui {");
  });

  it("finds the root of an npm or yarn workspace too, and refuses a malformed layers map there, naming its file", async () => {
    const root = mkdtempSync(join(scratch, "npm-repo-"));
    const manifest = (layers: unknown) =>
      writeFileSync(
        join(root, "package.json"),
        JSON.stringify({ workspaces: ["packages/*/*"], blocks: { layers } }),
      );

    manifest({ bht: ["packages/atoms/*"] });
    expect(
      await renderBlockFile(block("packages/atoms", undefined, root)),
    ).toContain("@layer bht {");
    manifest({ bht: "packages/atoms/*" });
    await expect(
      renderBlockFile(block("packages/atoms", undefined, root)),
    ).rejects.toThrow(`${join(root, "package.json")} "blocks"."layers"`);
  });

  it("refuses a setting that is not false or a layer name, naming the package.json key", async () => {
    await expect(
      renderBlockFile(block("apps/site", '{"layer":"a b; x"}')),
    ).rejects.toThrow(
      /"blocks"\."layer": "a b; x" is not false or a cascade layer name/,
    );
    await expect(
      renderBlockFile(block("apps/site", '{"layer":3}')),
    ).rejects.toThrow(/is not false or a cascade layer name/);
  });
});
