import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const BUILDER = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(BUILDER, "src/cli.ts");
const REACT_NATIVE_TYPES = join(
  BUILDER,
  "../../../packages-local/tooling/blocks-native-test/node_modules/react-native/types_generated/index.d.ts",
);
const TSUP = join(BUILDER, "node_modules/.bin/tsup");
// in the OS temp folder, so `eslint .` of the package never reads a folder a running test made; the builder's
// node_modules is linked in so tsup and the registry's build config resolve from it
/** A hung child is killed, so a stuck run fails the test instead of holding the suite. */
const SPAWN_TIMEOUT_MS = 150_000;
/** Each test spawns several tsup builds; under the pre-push hook, which runs every affected suite at once, two of them pass 60 s. */
const PACK_TEST_TIMEOUT_MS = 180_000;
const PATH_VARIABLE = "PATH";
const REGISTRY_ENV = join(
  BUILDER,
  "../../../packages-local/tooling/registry-env",
);
const scratch = (): string => {
  const folder = mkdtempSync(join(tmpdir(), "block-pack-"));
  const modules = join(folder, "node_modules");

  // the builder's own dependencies, plus the registry's build preset: it depends on the builder, so the builder
  // cannot depend on it (a cycle in the workspace graph), and the test links it in by path
  mkdirSync(join(modules, "@bht-component-registry"), { recursive: true });
  readdirSync(join(BUILDER, "node_modules")).forEach((name) =>
    symlinkSync(
      join(BUILDER, "node_modules", name),
      join(modules, name),
      "dir",
    ),
  );
  symlinkSync(
    REGISTRY_ENV,
    join(modules, "@bht-component-registry/env"),
    "dir",
  );

  return folder;
};
const pkg = scratch();
const nativePkg = scratch();
const IMPORT_OF_REACT_NATIVE =
  /(?:from\s*|import\s*\(?\s*|require\(\s*)["']react-native["']/;

afterAll(() => {
  rmSync(pkg, { recursive: true, force: true });
  rmSync(nativePkg, { recursive: true, force: true });
});

// the registry's build starts its second pass as `tsup`, found on the PATH as `pnpm exec` would set it
const run = (command: string, args: string[], cwd = pkg) =>
  spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: SPAWN_TIMEOUT_MS,
    killSignal: "SIGKILL",
    env: {
      ...process.env,
      [PATH_VARIABLE]: `${join(BUILDER, "node_modules/.bin")}:${process.env[PATH_VARIABLE] ?? ""}`,
    },
  });

const write = (name: string, text: string, dir = pkg) =>
  writeFileSync(join(dir, name), text);

describe("a package built with a block", () => {
  it(
    "still ships its CSS as ./styles.css, built by the registry's own tsup config, and packs it",
    () => {
      write(
        "package.json",
        JSON.stringify({
          name: "@scratch/thing",
          version: "1.0.0",
          type: "module",
          sideEffects: ["**/*.css"],
          exports: {
            ".": {
              types: "./dist/index.d.ts",
              import: "./dist/index.js",
              require: "./dist/index.cjs",
            },
            "./styles.css": "./dist/index.css",
          },
          files: ["dist", "index.ts", "thing.block.ts", "thing.block.css"],
        }),
      );
      write(
        "tsconfig.json",
        JSON.stringify({
          extends: "@bht-component-registry/env/tsconfig.json",
          compilerOptions: { outDir: "dist" },
          include: ["."],
          exclude: ["node_modules", "dist"],
        }),
      );
      write(
        "tsup.config.ts",
        `import { defineConfig } from "tsup";\nimport { createComponentConfig } from "@bht-component-registry/env";\n\nexport default defineConfig(createComponentConfig());\n`,
      );
      write(
        "thing.block.ts",
        `export const thing = { name: "BHT__Thing", definition: { opacity: 1, children: { label: { fontWeight: "600" } }, variants: { quiet: { opacity: 0.5 } } } };\n`,
      );
      write(
        "index.ts",
        `import "./thing.block.css";\n\nexport const THING_CLASS = "BHT__Thing";\n`,
      );

      // the package's build script is `block check && tsup`; this test writes the files with `block build` first
      expect(
        run(process.execPath, ["--import", "tsx", CLI, "build", "."]).status,
      ).toBe(0);
      const built = run(TSUP, []);

      expect(built.status, built.stderr + built.stdout).toBe(0);
      const css = readFileSync(join(pkg, "dist/index.css"), "utf8");

      expect(css).toContain(".BHT__Thing--quiet.BHT__Thing");
      expect(css).toContain(".BHT__Thing__label");

      const packed = run("npm", [
        "pack",
        "--dry-run",
        "--json",
        "--ignore-scripts",
      ]);
      const files =
        (
          JSON.parse(packed.stdout) as Array<{ files: Array<{ path: string }> }>
        )[0]?.files.map((file) => file.path) ?? [];
      const exported = (
        JSON.parse(readFileSync(join(pkg, "package.json"), "utf8")) as {
          exports: Record<string, string>;
        }
      ).exports["./styles.css"];

      expect(exported).toBe("./dist/index.css");
      expect(existsSync(join(pkg, "dist/index.css"))).toBe(true);
      expect(files).toEqual(
        expect.arrayContaining([
          "dist/index.css",
          "thing.block.css",
          "thing.block.ts",
        ]),
      );
    },
    PACK_TEST_TIMEOUT_MS,
  );
});

describe("a package with a web and a native renderer", () => {
  const files = (path: string) => readFileSync(join(nativePkg, path), "utf8");

  it(
    "builds a web bundle with no react-native in it and a native bundle beside it, and packs both renderers",
    () => {
      const dir = nativePkg;

      write(
        "package.json",
        JSON.stringify({
          name: "@scratch/native-thing",
          version: "1.0.0",
          type: "module",
          sideEffects: ["**/*.css"],
          exports: {
            ".": {
              "react-native": {
                types: "./dist/native/index.d.ts",
                default: "./dist/index.native.js",
              },
              types: "./dist/index.d.ts",
              import: "./dist/index.js",
              require: "./dist/index.cjs",
            },
            "./styles.css": "./dist/index.css",
          },
          "react-native": "./dist/index.native.js",
          files: [
            "dist",
            "index.ts",
            "thing.tsx",
            "thing.native.tsx",
            "thing.block.ts",
            "thing.block.css",
            "thing.block.native.ts",
          ],
          dependencies: { "@behivetech/blocks.core": "*" },
          peerDependencies: { react: "^19.2.7", "react-native": "*" },
          peerDependenciesMeta: {
            react: { optional: true },
            "react-native": { optional: true },
          },
        }),
        dir,
      );
      write(
        "tsconfig.json",
        JSON.stringify({
          extends: "@bht-component-registry/env/tsconfig.json",
          // the native declarations type-check the native program, which needs React Native's types: the
          // native test package has them, as the pilots' tsconfig points at them (absolute, the scratch
          // folder is in tmp)
          compilerOptions: {
            outDir: "dist",
            paths: { "react-native": [REACT_NATIVE_TYPES] },
          },
          include: ["index.ts", "thing.tsx", "thing.block.ts"],
          exclude: ["node_modules", "dist"],
        }),
        dir,
      );
      write(
        "tsup.config.ts",
        `import { defineConfig } from "tsup";\nimport { createComponentConfig } from "@bht-component-registry/env";\n\nexport default defineConfig(createComponentConfig({ native: true }));\n`,
        dir,
      );
      write(
        "thing.block.ts",
        `import { defineBlock } from "@behivetech/blocks.core";\n\nexport const thing = defineBlock("BHT__Thing", { opacity: 1, children: { label: { fontWeight: "600" } }, variants: { quiet: { opacity: 0.5 } } });\n`,
        dir,
      );
      write(
        "thing.tsx",
        `import { useBlock } from "@behivetech/blocks.core";\nimport "./thing.block.css";\nimport { thing } from "./thing.block";\n\nexport const useThing = (quiet: boolean) => useBlock(thing, { quiet });\n`,
        dir,
      );
      write(
        "thing.native.tsx",
        `import { useBlock } from "@behivetech/blocks.core/native";\nimport { Pressable } from "react-native";\nimport { thing } from "./thing.block";\n\nexport const useThing = (quiet: boolean): unknown => [Pressable, useBlock(thing, { quiet })];\n`,
        dir,
      );
      write("index.ts", `export * from "./thing";\n`, dir);

      expect(
        run(process.execPath, ["--import", "tsx", CLI, "build", "."], dir)
          .status,
      ).toBe(0);
      const built = run(TSUP, [], dir);

      expect(built.status, built.stderr + built.stdout).toBe(0);

      ["dist/index.js", "dist/index.cjs"].forEach((web) => {
        expect(files(web), web).not.toMatch(IMPORT_OF_REACT_NATIVE);
        expect(files(web), web).not.toContain("StyleSheet");
      });
      const native = files("dist/index.native.js");

      expect(native).toMatch(IMPORT_OF_REACT_NATIVE);
      expect(native).toContain("Pressable");
      expect(native).toContain("--quiet");
      expect(native).toContain("createNativeBlock");
      expect(native).toContain("@behivetech/blocks.core/native");
      // the web bundle imports the block package's root only
      expect(files("dist/index.js")).not.toContain("blocks.core/native");
      // the stylesheet is the web passes' alone
      expect(files("dist/index.css")).toContain(
        ".BHT__Thing--quiet.BHT__Thing",
      );
      expect(existsSync(join(nativePkg, "dist/index.native.css"))).toBe(false);

      const packed = run(
        "npm",
        ["pack", "--dry-run", "--json", "--ignore-scripts"],
        dir,
      );
      const listed =
        (
          JSON.parse(packed.stdout) as Array<{ files: Array<{ path: string }> }>
        )[0]?.files.map((file) => file.path) ?? [];
      const manifest = JSON.parse(files("package.json")) as {
        dependencies: Record<string, string>;
        peerDependenciesMeta: Record<string, { optional?: boolean }>;
      };

      expect(listed).toEqual(
        expect.arrayContaining([
          "thing.tsx",
          "thing.native.tsx",
          "thing.block.native.ts",
          "dist/index.js",
          "dist/index.cjs",
          "dist/index.native.js",
          "dist/index.d.ts",
          "dist/native/index.d.ts",
        ]),
      );
      expect(Object.keys(manifest.dependencies)).not.toContain("react-native");
      expect(manifest.peerDependenciesMeta["react-native"]).toEqual({
        optional: true,
      });
    },
    PACK_TEST_TIMEOUT_MS,
  );
});

describe("the packed builder, installed in a project outside this repository", () => {
  it(
    "lints a folder that breaks each rule, each finding named by its rule",
    () => {
      const stage = mkdtempSync(join(tmpdir(), "block-lint-pack-"));
      const project = join(stage, "project");

      try {
        // the package as `npm pack` would send it: its package.json, its bin and a build of its source
        mkdirSync(join(stage, "builder"));
        cpSync(
          join(BUILDER, "package.json"),
          join(stage, "builder/package.json"),
        );
        cpSync(
          join(BUILDER, "block-css.d.ts"),
          join(stage, "builder/block-css.d.ts"),
        );
        cpSync(join(BUILDER, "bin"), join(stage, "builder/bin"), {
          recursive: true,
        });
        const built = run(
          TSUP,
          ["--out-dir", join(stage, "builder/dist")],
          BUILDER,
        );

        expect(built.status, built.stderr + built.stdout).toBe(0);
        const packed = run(
          "npm",
          ["pack", "--ignore-scripts", "--pack-destination", stage],
          join(stage, "builder"),
        );

        expect(packed.status, packed.stderr).toBe(0);
        const tarball = readdirSync(stage).find((name) =>
          name.endsWith(".tgz"),
        );

        // installed: the tarball unpacked into the project's node_modules, beside the package's dependencies
        const installed = join(project, "node_modules/@behivetech");

        mkdirSync(installed, { recursive: true });
        for (const name of readdirSync(join(BUILDER, "node_modules"))) {
          if (name !== "@behivetech" && !name.startsWith(".")) {
            symlinkSync(
              join(BUILDER, "node_modules", name),
              join(project, "node_modules", name),
              "dir",
            );
          }
        }
        for (const name of ["blocks.core", "tokens"]) {
          symlinkSync(
            join(BUILDER, "node_modules/@behivetech", name),
            join(installed, name),
            "dir",
          );
        }
        mkdirSync(join(installed, "blocks.builder"), { recursive: true });
        expect(
          run(
            "tar",
            [
              "-xzf",
              join(stage, tarball ?? "missing.tgz"),
              "-C",
              join(installed, "blocks.builder"),
              "--strip-components=1",
            ],
            stage,
          ).status,
        ).toBe(0);

        // the subpaths a library outside the repo uses: the css typing and the native preset
        expect(
          existsSync(join(installed, "blocks.builder/block-css.d.ts")),
        ).toBe(true);
        expect(
          existsSync(join(installed, "blocks.builder/dist/native-preset.js")),
        ).toBe(true);
        expect(
          run(
            process.execPath,
            [
              "--input-type=module",
              "-e",
              'const preset = await import("@behivetech/blocks.builder/native-preset"); if (typeof preset.nativePassConfig !== "function") process.exit(3);',
            ],
            project,
          ).status,
        ).toBe(0);

        const block = (name: string) =>
          `import { defineBlock } from "@behivetech/blocks.core";\n\nexport const ${name} = defineBlock("${name}", { children: { title: {}, body: {} }, variants: { quiet: {} } });\n`;
        const files: Record<string, string> = {
          "package.json": JSON.stringify({
            name: "outside",
            type: "module",
            dependencies: { next: "*" },
            // the one stylesheet another package's component may import, in the project's own settings
            blocks: {
              lint: {
                crossPackageCss: {
                  w3: { "w3.tsx": ["@acme/lib/lib.block.css"] },
                },
              },
            },
          }),
          // unused-child, unused-variant, scss-and-block and hand-written-css, in one folder
          "src/a/a.block.ts": block("a"),
          "src/a/a.tsx": `import { useBlock } from "@behivetech/blocks.core";\nimport { a } from "./a.block";\n\nexport const A = ({ styles }) => {\n  const [rootProps, childProps] = useBlock(a, {}, { styles });\n\n  return <div {...rootProps}><i {...childProps("title")} /></div>;\n};\n`,
          "src/a/a.module.scss": ".a {}\n",
          "src/a/a.legacy.css": ".a {}\n",
          // unused-block
          "src/b/b.block.ts": block("b"),
          // block-outside-block-file, block-import-path and class-outside-spread
          "src/c/c.tsx": `import { c } from "@/c.block";\nimport { defineBlock } from "@behivetech/blocks.core";\n\nexport const x = defineBlock("x", {});\nexport const C = () => <div className="c" />;\n`,
          // styles-not-passed, for both hooks
          "src/d/d.block.ts": block("d"),
          "src/d/d.tsx": `import { useBlock } from "@behivetech/blocks.core";\nimport { d } from "./d.block";\n\nexport const D = () => {\n  const [rootProps, childProps] = useBlock(d, { quiet: true });\n\n  return <div {...rootProps}><i {...childProps("title")} /><i {...childProps("body")} /></div>;\n};\n`,
          "src/e/e.block.ts": block("e"),
          "src/e/e.tsx": `import { resolveBlock } from "@behivetech/blocks.core";\nimport { e } from "./e.block";\n\nexport const E = async ({ styles }) => {\n  const { root, child } = resolveBlock(e, { quiet: true });\n\n  return <div {...root}><i {...child("title")} /><i {...child("body")} /></div>;\n};\n`,
          // definition-outside-call
          "src/f/f.block.ts": `import { defineBlock } from "@behivetech/blocks.core";\n\nconst definition = {};\nexport const f = defineBlock("f", definition);\n`,
          // block-file-exports
          "src/g/g.block.ts": `${block("g")}export const notABlock = 1;\n`,
          // web-only-block-in-native
          "packages/w/package.json": JSON.stringify({
            name: "w",
            blocks: { native: false },
          }),
          "packages/w/w.block.ts": block("w"),
          "packages/w/w.native.tsx": `import { w } from "./w.block";\n\nexport const W = () => w;\n`,
          // cross-package-css: w2 imports another workspace package's stylesheet, w3 is listed in the settings
          "packages/lib/package.json": JSON.stringify({ name: "@acme/lib" }),
          "packages/w2/package.json": JSON.stringify({ name: "w2" }),
          "packages/w2/w2.tsx": `import "@acme/lib/lib.block.css";\n\nexport const W2 = () => null;\n`,
          "packages/w3/package.json": JSON.stringify({ name: "w3" }),
          "packages/w3/w3.tsx": `import "@acme/lib/lib.block.css";\n\nexport const W3 = () => null;\n`,
          // unreadable-package-json
          "packages/bad/package.json": "{ not json",
          "packages/bad/bad.block.ts": block("bad"),
          // block-beside-route, in the package's root-level app folder
          "app/page/page.block.ts": block("page"),
        };

        for (const [name, text] of Object.entries(files)) {
          mkdirSync(dirname(join(project, name)), { recursive: true });
          writeFileSync(join(project, name), text);
        }

        const linted = run(
          process.execPath,
          [join(installed, "blocks.builder/bin/block.mjs"), "lint", "."],
          project,
        );
        const rules = [
          "unused-child",
          "unused-variant",
          "scss-and-block",
          "hand-written-css",
          "unused-block",
          "block-outside-block-file",
          "block-import-path",
          "class-outside-spread",
          "styles-not-passed",
          "definition-outside-call",
          "block-beside-route",
          "block-file-exports",
          "web-only-block-in-native",
          "cross-package-css",
          "unreadable-package-json",
        ];

        expect(linted.status, linted.stdout).toBe(1);
        for (const rule of rules) {
          expect(linted.stderr, rule).toMatch(
            new RegExp(`^\\S+:\\d+ {2}${rule} {2}\\S`, "m"),
          );
        }
        // the setting lists w3's import and not w2's
        expect(linted.stderr).toMatch(
          /packages\/w2\/w2\.tsx:1 {2}cross-package-css/,
        );
        expect(linted.stderr).not.toContain("packages/w3/w3.tsx");
        expect(linted.stderr).toContain("resolveBlock is called without");
        expect(linted.stderr).toContain("useBlock is called without");

        // the `./lint` subpath resolves from the installed package, and reads the project's settings
        const imported = run(
          process.execPath,
          [
            "--input-type=module",
            "-e",
            'const lint = await import("@behivetech/blocks.builder/lint"); const made = await import("@behivetech/blocks.builder/new"); console.log(typeof lint.lintFolders, typeof lint.checkBlockFolder, JSON.stringify(Object.keys(lint.readLintSettings(process.cwd()).crossPackageCss)), typeof made.blockFiles, typeof made.scaffoldBlock);',
          ],
          project,
        );

        expect(imported.status, imported.stderr).toBe(0);
        expect(imported.stdout.trim()).toBe(
          'function function ["w3"] function function',
        );
      } finally {
        rmSync(stage, { recursive: true, force: true });
      }
    },
    PACK_TEST_TIMEOUT_MS,
  );
});
