import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/*
 * Proves what a consumer gets: the dist the package's build wrote (`test:pack` depends on it) is packed with `npm pack` and
 * unpacked into a scratch `node_modules`, where Node's own export-condition resolution (the algorithm
 * Metro implements, with `react-native` as a condition) is asked where the package root goes.
 */

const PACKAGE = join(dirname(fileURLToPath(import.meta.url)), "..");
const TIMEOUT_MS = 120_000;
// outside the package: inside it, Node would resolve the package name to the package itself
const scratch = realpathSync(mkdtempSync(join(tmpdir(), "blocks-core-pack-")));
const built = join(scratch, "package");
const installed = join(scratch, "app/node_modules/@behivetech/blocks.core");
const IMPORT_OF_REACT_NATIVE =
  /(?:from\s*|import\s*\(?\s*|require\(\s*)["']react-native["']/;

const run = (command: string, args: string[], cwd: string) =>
  spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: TIMEOUT_MS,
    killSignal: "SIGKILL",
  });

const read = (file: string) => readFileSync(join(installed, file), "utf8");

/** The files esbuild splits out of the ESM entries for what they share. */
const chunkFiles = (): string[] =>
  readdirSync(join(installed, "dist")).filter(
    (name) => name.startsWith("chunk-") && name.endsWith(".js"),
  );

const manifest = () =>
  JSON.parse(read("package.json")) as {
    exports: Record<string, Record<string, unknown>>;
    dependencies?: Record<string, string>;
    peerDependencies: Record<string, string>;
    peerDependenciesMeta: Record<string, { optional?: boolean }>;
  };

/** Where Node resolves the package root, with and without the `react-native` condition. */
const resolveRoot = (
  condition?: string,
  specifier = "@behivetech/blocks.core",
): string => {
  const result = run(
    process.execPath,
    [
      ...(condition ? [`--conditions=${condition}`] : []),
      "--input-type=module",
      "-e",
      `console.log(import.meta.resolve('${specifier}'))`,
    ],
    join(scratch, "app"),
  );

  expect(result.status, result.stderr).toBe(0);

  return result.stdout.trim().replace(/^file:\/\//, "");
};

beforeAll(() => {
  mkdirSync(built, { recursive: true });
  cpSync(join(PACKAGE, "package.json"), join(built, "package.json"));
  cpSync(join(PACKAGE, "README.md"), join(built, "README.md"));
  cpSync(join(PACKAGE, "dist"), join(built, "dist"), { recursive: true });
  const packed = run(
    "npm",
    ["pack", "--ignore-scripts", "--pack-destination", scratch, "--json"],
    built,
  );

  expect(packed.status, packed.stderr).toBe(0);
  const tarball = (JSON.parse(packed.stdout) as [{ filename: string }])[0]
    .filename;

  mkdirSync(installed, { recursive: true });
  expect(
    run(
      "tar",
      ["-xzf", join(scratch, tarball), "--strip-components=1", "-C", installed],
      scratch,
    ).status,
  ).toBe(0);
}, TIMEOUT_MS);

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe("the packed @behivetech/blocks.core", () => {
  it("ships the web entry and the ./native subpath side by side", () => {
    expect(readdirSync(join(installed, "dist"))).toEqual(
      expect.arrayContaining([
        "index.js",
        "index.cjs",
        "index.d.ts",
        "native.js",
        "native.cjs",
        "native.d.ts",
      ]),
    );
  });

  it("builds the web bundle with no import of react-native, and no React", () => {
    const web = ["dist/index.js", "dist/index.cjs", "dist/index.d.ts"];
    const chunks = chunkFiles().map((name) => `dist/${name}`);

    for (const file of [...web, ...chunks]) {
      expect(read(file), file).not.toMatch(IMPORT_OF_REACT_NATIVE);
      // the declarations may name React's types (`children`); the JavaScript imports nothing from React
      if (!file.endsWith(".d.ts")) {
        expect(read(file), file).not.toMatch(/["']react["']/);
      }
    }
  });

  it("builds the native bundle against react-native and react, which it does not bundle", () => {
    expect(read("dist/native.js")).toMatch(IMPORT_OF_REACT_NATIVE);
    expect(read("dist/native.js")).toMatch(/from\s*["']react["']/);
    expect(read("dist/native.cjs")).toMatch(IMPORT_OF_REACT_NATIVE);
  });

  it("loads the safe-area library with a require standing in a try, which Metro keeps in the app's bundle", () => {
    const LIBRARY = `["']react-native-safe-area-context["']`;
    const IN_A_TRY = new RegExp(
      `try\\s*\\{\\s*[\\w$]+\\s*=\\s*require\\(\\s*${LIBRARY}\\s*\\)`,
    );
    // the shim Metro does not read as a dependency, and the import it serves as a chunk of its own
    const UNSEEN_OR_SPLIT = new RegExp(`(?:__require|import)\\(\\s*${LIBRARY}`);
    const esm = ["native.js", ...chunkFiles()].map((name) =>
      read(`dist/${name}`),
    );

    const named = (code: string) => code.match(new RegExp(LIBRARY, "g")) ?? [];

    // named once, so there is no second `require` outside the `try` and no static import beside it
    expect(named(esm.join("\n"))).toHaveLength(1);
    expect(named(read("dist/native.cjs"))).toHaveLength(1);
    expect(esm.filter((code) => IN_A_TRY.test(code))).toHaveLength(1);
    expect(read("dist/native.cjs")).toMatch(IN_A_TRY);
    for (const code of [...esm, read("dist/native.cjs")]) {
      expect(code).not.toMatch(UNSEEN_OR_SPLIT);
    }
  });

  it("exports ./native with its own types and keeps the root web-only, with no react-native condition", () => {
    const { exports } = manifest();

    expect(exports["./native"]).toEqual({
      types: "./dist/native.d.ts",
      import: "./dist/native.js",
      require: "./dist/native.cjs",
    });
    expect(Object.keys(exports["."] ?? {})).toEqual([
      "types",
      "import",
      "require",
    ]);
    expect(
      (JSON.parse(read("package.json")) as Record<string, unknown>)[
        "react-native"
      ],
    ).toBeUndefined();
  });

  it("resolves the root to the web entry whatever the conditions, and ./native to the native one", () => {
    const web = join(installed, "dist/index.js");
    const native = join(installed, "dist/native.js");

    expect(resolveRoot()).toBe(web);
    expect(resolveRoot("react-native")).toBe(web);
    expect(resolveRoot(undefined, "@behivetech/blocks.core/native")).toBe(
      native,
    );
    expect(resolveRoot("react-native", "@behivetech/blocks.core/native")).toBe(
      native,
    );
  });

  it("exports the build-time tables and checks from ./build only, and from no file a renderer loads", () => {
    const exportsOf = (file: string): string[] =>
      [...read(`dist/${file}`).matchAll(/^export\s*\{([^}]*)\}/gm)].flatMap(
        ([, list = ""]) =>
          list
            .split(",")
            .map(
              (name) =>
                name
                  .trim()
                  .split(/\s+as\s+/)
                  .pop() ?? "",
            )
            .filter(Boolean),
      );
    const buildTime = exportsOf("build.js");
    // what a native renderer reads at run time (a breakpoint in dp): ./native exports these two as well
    const alsoNative = ["BREAKPOINTS_REM", "REM_DP"];
    // the large tables and the checks: no renderer calls them, so no run-time file may export one
    const tables = [
      "explainA11y",
      "explainVars",
      "ROLES",
      "LABEL_ROLES",
      "RESERVED_KEYS",
      "SCOPE_KEYS",
      "WEB_ONLY_KEYS",
      "PAGE_MARGIN_BOXES",
      "UNIVERSAL_STYLE_KEYS",
    ];

    expect(resolveRoot(undefined, "@behivetech/blocks.core/build")).toBe(
      join(installed, "dist/build.js"),
    );
    expect(buildTime).toEqual(expect.arrayContaining(tables));
    // the entries a renderer imports export nothing of the build entry
    expect(
      exportsOf("index.js").filter((name) => buildTime.includes(name)),
    ).toEqual([]);
    expect(
      exportsOf("native.js")
        .filter((name) => buildTime.includes(name))
        .sort(),
    ).toEqual(alsoNative);
    // A bundler keeps every export of a file a page loads. The files esbuild splits out for the entries
    // export what the run time shares (the ARIA attribute names, say), and none of the tables or checks.
    for (const file of chunkFiles()) {
      expect(
        exportsOf(file).filter((name) => tables.includes(name)),
        file,
      ).toEqual([]);
    }
    // and the build entry stands alone: it imports no file of the run-time entries
    expect(read("dist/build.js")).not.toMatch(/from\s*["']\.\//);
  });

  describe("type-checking a package with both renderers in one program", () => {
    const app = () => join(scratch, "app");
    const BLOCK = `import { defineBlock } from "@behivetech/blocks.core";\n\nexport const thing = defineBlock("BHT__Thing", { opacity: 1, children: { label: { fontWeight: "600" } }, variants: { quiet: { opacity: 0.5 } } });\n`;

    const check = (files: Record<string, string>) => {
      Object.entries(files).forEach(([name, text]) =>
        writeFileSync(join(app(), name), text),
      );
      writeFileSync(
        join(app(), "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            strict: true,
            noEmit: true,
            module: "ESNext",
            moduleResolution: "Bundler",
            target: "ES2022",
            skipLibCheck: true,
          },
          include: ["."],
        }),
      );

      return run(join(PACKAGE, "node_modules/.bin/tsc"), ["-p", "."], app());
    };

    it(
      "gives thing.tsx the web types and thing.native.tsx the native types, with include . and no customConditions",
      () => {
        const result = check({
          "thing.block.ts": BLOCK,
          "thing.tsx": `import { useBlock } from "@behivetech/blocks.core";\nimport { thing } from "./thing.block";\n\nexport const useWeb = () => useBlock(thing, { quiet: true }, { className: "x" });\n`,
          "thing.native.tsx": `import { useBlock } from "@behivetech/blocks.core/native";\nimport { thing } from "./thing.block";\n\nexport const useNative = () => useBlock(thing, { quiet: true }, { style: { opacity: 1 } });\n`,
        });

        expect(result.status, result.stdout + result.stderr).toBe(0);
      },
      TIMEOUT_MS,
    );

    it(
      "refuses style in the web file and className in the native one",
      () => {
        const result = check({
          "thing.block.ts": BLOCK,
          "thing.tsx": `import { useBlock } from "@behivetech/blocks.core";\nimport { thing } from "./thing.block";\n\n// @ts-expect-error style is native-only\nexport const useWeb = () => useBlock(thing, {}, { style: { opacity: 1 } });\n`,
          "thing.native.tsx": `import { useBlock } from "@behivetech/blocks.core/native";\nimport { thing } from "./thing.block";\n\n// @ts-expect-error className is web-only\nexport const useNative = () => useBlock(thing, {}, { className: "x" });\n`,
        });

        expect(result.status, result.stdout + result.stderr).toBe(0);
      },
      TIMEOUT_MS,
    );
  });

  it("makes react-native an optional peer, so a web install never installs it", () => {
    const { dependencies, peerDependencies, peerDependenciesMeta } = manifest();

    expect(Object.keys(dependencies ?? {})).not.toContain("react-native");
    expect(peerDependencies["react-native"]).toBe("*");
    expect(peerDependenciesMeta["react-native"]).toEqual({ optional: true });
    expect(peerDependenciesMeta.react).toEqual({ optional: true });
  });

  it("keeps the token references the same on both platforms", () => {
    expect(existsSync(join(installed, "dist/tokens.js"))).toBe(true);
    expect(manifest().exports["./tokens"]).not.toHaveProperty("react-native");
  });
});
