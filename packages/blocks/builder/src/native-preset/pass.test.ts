import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build as esbuild } from "esbuild";
import { build as tsup } from "tsup";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emitNativeDeclarations } from "./declarations.js";
import {
  nativeEntries,
  nativeEsbuildOptions,
  nativePassConfig,
} from "./pass.js";

/** A real bundler run: slow when the machine is busy. */
const BUILD_TIMEOUT_MS = 60_000;
const BASE = {
  entry: ["index.ts"],
  external: ["react"],
  plugins: [],
  esbuildPlugins: [],
};
let dir: string;

const write = (name: string, text: string) =>
  writeFileSync(join(dir, name), text);

/** A package with a web and a native component, reached by a relative `.js` and an extensionless specifier. */
const writePackage = () => {
  write("index.ts", 'export { A } from "./a.js";\nexport { B } from "./b";\n');
  write(
    "a.tsx",
    'import { createElement } from "react-dom";\nexport const A = () => createElement("button");\n',
  );
  write("a.native.tsx", 'export const A = () => "native-a";\n');
  write("b.tsx", 'export const B = "web-b";\n');
  write("b.native.tsx", 'export const B = "native-b";\n');
  write(
    "tsconfig.json",
    JSON.stringify({
      compilerOptions: {
        moduleResolution: "bundler",
        module: "ESNext",
        jsx: "react-jsx",
      },
      include: ["."],
      exclude: ["dist"],
    }),
  );
};

const expectNativeBundle = (bundle: string) => {
  expect(bundle).toContain("native-a");
  expect(bundle).toContain("native-b");
  expect(bundle).not.toContain("react-dom");
  expect(bundle).not.toContain('"button"');
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "native-preset-"));
});

afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

describe("the native bundle through tsup", () => {
  it(
    "resolves a relative .js specifier to the .native file, not the web component, and writes the declarations",
    async () => {
      writePackage();
      const config = nativePassConfig({}, BASE, true);

      await tsup({
        ...config,
        onSuccess: async () => {
          vi.spyOn(process, "cwd").mockReturnValue(dir);
          await (config.onSuccess as () => Promise<void>)();
        },
        config: false,
        silent: true,
        entry: { "index.native": join(dir, "index.ts") },
        outDir: join(dir, "dist"),
      });

      expectNativeBundle(
        readFileSync(join(dir, "dist/index.native.js"), "utf8"),
      );
      expect(
        readFileSync(join(dir, "dist/native/index.d.ts"), "utf8"),
      ).toContain("./a.native");
    },
    BUILD_TIMEOUT_MS,
  );
});

describe("the native bundle through esbuild", () => {
  it(
    "gets the same bundle from nativeEsbuildOptions",
    async () => {
      writePackage();
      await esbuild({
        ...nativeEsbuildOptions(),
        entryPoints: [join(dir, "index.ts")],
        outfile: join(dir, "dist/index.native.js"),
        bundle: true,
        format: "esm",
        jsx: "automatic",
        external: ["react-native", "react-dom"],
        logLevel: "silent",
      });
      emitNativeDeclarations(dir, ["index.ts"]);

      const bundle = readFileSync(join(dir, "dist/index.native.js"), "utf8");

      expect(bundle).toContain("native-a");
      expect(bundle).toContain("native-b");
      expect(bundle).not.toContain('"button"');
      expect(
        readFileSync(join(dir, "dist/native/index.d.ts"), "utf8"),
      ).toContain("./b.native");
    },
    BUILD_TIMEOUT_MS,
  );
});

describe("nativePassConfig", () => {
  it("puts the native extensions first and keeps react-native external, with no stylesheet", () => {
    const config = nativePassConfig({}, BASE, true);
    const options = { resolveExtensions: [] as string[] };

    config.esbuildOptions?.(options as never, {} as never);

    expect(options.resolveExtensions.slice(0, 3)).toEqual([
      ".native.tsx",
      ".native.ts",
      ".tsx",
    ]);
    expect(config.external).toEqual(["react", "react-native"]);
    expect(config.loader).toEqual({ ".css": "empty", ".scss": "empty" });
    expect(config.dts).toBe(false);
  });

  it("carries the package's own options over and calls its own esbuildOptions first", () => {
    const own = vi.fn();
    const config = nativePassConfig(
      { target: "es2022", external: ["extra"], esbuildOptions: own },
      BASE,
      true,
    );

    config.esbuildOptions?.({} as never, {} as never);

    expect(config.target).toBe("es2022");
    expect(config.external).toContain("extra");
    expect(own).toHaveBeenCalledOnce();
  });
});

describe("nativeEntries", () => {
  it("adds .native to an object entry's names and names a list's by its files", () => {
    expect(
      nativeEntries({ index: "src/index.ts", "rich-text": "src/r.ts" }),
    ).toEqual({
      "index.native": "src/index.ts",
      "rich-text.native": "src/r.ts",
    });
    expect(nativeEntries(["src/index.ts"])).toEqual({
      "src/index.native": "src/index.ts",
    });
  });

  it("names a list's file with any extension alike for the bundle and the declarations", () => {
    expect(nativeEntries(["src/index.mts"])).toEqual({
      "src/index.native": "src/index.mts",
    });
  });

  it("builds only the entries it is told to", () => {
    expect(
      nativeEntries({ index: "i.ts", sanitize: "s.ts" }, ["index"]),
    ).toEqual({ "index.native": "i.ts" });
  });

  it("refuses an empty list and an entry the package does not have", () => {
    expect(() => nativeEntries({ index: "i.ts" }, [])).toThrow(/empty list/);
    expect(() => nativeEntries({ index: "i.ts" }, ["nope"])).toThrow(/"nope"/);
  });
});
