import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emitNativeDeclarations, nativeTwin } from "./declarations.js";

/** A TypeScript program per test: slow when the machine is busy. */
vi.setConfig({ testTimeout: 60_000 });

let folder: string;

const write = (name: string, text: string) =>
  writeFileSync(join(folder, name), text);
const read = (name: string) =>
  readFileSync(join(folder, "dist/native", name), "utf8");

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "native-declarations-"));
  mkdirSync(folder, { recursive: true });
  write(
    "tsconfig.json",
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "bundler",
        strict: true,
        skipLibCheck: true,
        jsx: "react-jsx",
      },
      include: ["."],
      exclude: ["dist"],
    }),
  );
  write(
    "card.tsx",
    'export type Size = "sm" | "lg";\nexport const Card = (props: { className?: string }) => props.className;\n',
  );
  write(
    "card.native.tsx",
    'import type { Size } from "./card";\nexport type { Size } from "./card";\nexport const Card = (props: { size?: Size; onPress?: () => void }) => props.size;\n',
  );
  write(
    "index.ts",
    'export { Card } from "./card";\nexport type { Size } from "./card";\n',
  );
});

afterEach(() => rmSync(folder, { recursive: true, force: true }));

describe("nativeTwin", () => {
  it("finds the native entry point of a folder import", () => {
    mkdirSync(join(folder, "parts"));
    write("parts/index.tsx", "export const P = 1;\n");
    write("parts/index.native.tsx", "export const P = 2;\n");

    expect(nativeTwin(join(folder, "index.ts"), "./parts")).toBe(
      join(folder, "parts", "index.native.tsx"),
    );
  });

  it("finds the native file of a relative specifier, but never the importer itself", () => {
    expect(nativeTwin(join(folder, "index.ts"), "./card")).toBe(
      join(folder, "card.native.tsx"),
    );
    expect(
      nativeTwin(join(folder, "card.native.tsx"), "./card"),
    ).toBeUndefined();
    expect(nativeTwin(join(folder, "index.ts"), "react")).toBeUndefined();
  });
});

describe("emitNativeDeclarations", () => {
  it("declares the native component under its own name, and points a native file's twin import at the web file", () => {
    emitNativeDeclarations(folder);

    expect(read("index.d.ts")).toContain('from "./card.native"');
    expect(read("card.native.d.ts")).toContain("onPress");
    expect(read("card.native.d.ts")).toContain('from "./card"');
    expect(read("card.d.ts")).toContain("className");
  });

  it("writes the declarations for a folder named with a trailing slash or as '.'", () => {
    emitNativeDeclarations(`${folder}/`);
    expect(read("index.d.ts")).toContain("./card.native");

    const before = process.cwd();

    process.chdir(folder);
    try {
      emitNativeDeclarations(".");
    } finally {
      process.chdir(before);
    }
    expect(read("index.d.ts")).toContain("./card.native");
  });

  it("fails when an entry compiles and emits no declaration, instead of reporting success", () => {
    write("only-types.d.ts", "export type Only = 1;\n");

    expect(() => emitNativeDeclarations(folder, ["only-types.d.ts"])).toThrow(
      /no declaration was written for the entry only-types\.d\.ts/,
    );
  });

  it("names the package.json that is not valid JSON, for an .mts entry", () => {
    write("package.json", '{ "type": "module", }');
    write("src-entry.mts", "export const a = 1;\n");

    expect(() => emitNativeDeclarations(folder, ["src-entry.mts"])).toThrow(
      /package\.json is not valid JSON/,
    );
  });

  it("refuses an .mts entry in a CommonJS package before it touches dist/native", () => {
    write("package.json", JSON.stringify({ name: "p" }));
    write("index.ts", "export const a = 1;\n");
    write("src-entry.mts", "export const b = 1;\n");
    mkdirSync(join(folder, "dist/native"), { recursive: true });
    write("dist/native/old.d.ts", "export declare const old: 1;\n");

    expect(() =>
      emitNativeDeclarations(folder, {
        index: "index.ts",
        other: "src-entry.mts",
      }),
    ).toThrow(/without "type": "module"/);
    expect(read("old.d.ts")).toContain("old");
    expect(existsSync(join(folder, "dist/native/index.d.ts"))).toBe(false);
  });

  it("names the declaration of an entry by its output name, whatever folder its source is in", () => {
    mkdirSync(join(folder, "src"));
    write("src/card.tsx", "export const Card = () => 1;\n");
    write(
      "src/card.native.tsx",
      "export const Card = (p: { onPress?: () => void }) => p;\n",
    );
    write("src/index.ts", 'export { Card } from "./card";\n');

    emitNativeDeclarations(folder, { index: "src/index.ts" });

    expect(read("index.d.ts")).toContain('export * from "./src/index"');
    expect(read("src/index.d.ts")).toContain("./card.native");
  });

  describe("the default export of an entry named apart from its source", () => {
    const stub = (source: string, others: Record<string, string> = {}) => {
      mkdirSync(join(folder, "src"));
      write(
        "src/card.tsx",
        "export const Card = () => 1;\nexport default Card;\n",
      );
      write(
        "src/card.native.tsx",
        "const Card = () => 1;\nexport default Card;\nexport const x = 1;\n",
      );
      write("src/index.ts", source);
      emitNativeDeclarations(folder, { index: "src/index.ts", ...others });

      return read("index.d.ts");
    };

    it("is re-exported when the entry re-exports a default", () => {
      expect(stub('export { default } from "./card";\n')).toContain(
        'export { default } from "./src/index"',
      );
    });

    it("is re-exported when the entry has its own default", () => {
      expect(stub("const a = 1;\nexport default a;\n")).toContain("default");
    });

    it.each([
      [
        "a name that starts with default",
        'export { x as defaultValue } from "./card";\n',
      ],
      [
        "a comment",
        '// export default is not here\nexport { x } from "./card";\n',
      ],
      [
        "a default re-exported under a name",
        'export { default as Card } from "./card";\n',
      ],
      ["only type exports", "export type Size = 1 | 2;\n"],
    ])("is not written for %s", (_what, source) => {
      const text = stub(source);

      expect(text).toContain('export * from "./src/index"');
      expect(text).not.toContain("default");
    });

    it("is written for two entries that share a source", () => {
      stub('export { default } from "./card";\n', { main: "src/index.ts" });

      expect(read("main.d.ts")).toBe(read("index.d.ts"));
    });

    it("keeps the extension of an .mts entry in the re-export", () => {
      mkdirSync(join(folder, "src"));
      write("src/index.mts", "export const a = 1;\n");
      write("package.json", JSON.stringify({ type: "module" }));
      emitNativeDeclarations(folder, ["src/index.mts"]);
      expect(read("src/index.d.mts")).toContain("export declare const a");

      emitNativeDeclarations(folder, { index: "src/index.mts" });

      expect(read("index.d.ts")).toContain('"./src/index.mjs"');
    });

    it('refuses an .mts entry in a package that is not "type": "module"', () => {
      mkdirSync(join(folder, "src"));
      write("src/index.mts", "export const a = 1;\n");

      expect(() =>
        emitNativeDeclarations(folder, { index: "src/index.mts" }),
      ).toThrow(/TS1479/);
    });

    it("writes ./card.mjs, not ./card.mts, for an import of an .mts file", () => {
      mkdirSync(join(folder, "src"));
      write("package.json", JSON.stringify({ type: "module" }));
      write("src/card.mts", "export const card = 1;\n");
      write("src/index.mts", 'export { card } from "./card.mjs";\n');
      emitNativeDeclarations(folder, { index: "src/index.mts" });

      expect(read("src/index.d.mts")).toContain('"./card.mjs"');
    });

    it("refuses an absolute path in a list of entries", () => {
      expect(() =>
        emitNativeDeclarations(folder, [join(folder, "card.tsx")]),
      ).toThrow(/absolute/);
    });
  });

  it("writes to dist/native when the package's tsconfig sets a declarationDir of its own", () => {
    write(
      "tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          target: "ES2022",
          module: "ESNext",
          moduleResolution: "bundler",
          strict: true,
          skipLibCheck: true,
          jsx: "react-jsx",
          declarationDir: "other-types",
        },
        include: ["."],
        exclude: ["dist", "other-types"],
      }),
    );

    emitNativeDeclarations(folder);

    expect(read("index.d.ts")).toContain("./card.native");
    expect(existsSync(join(folder, "other-types"))).toBe(false);
  });

  it("declares a folder entry point from its native file", () => {
    mkdirSync(join(folder, "parts"));
    write(
      "parts/index.tsx",
      "export const P = (props: { className?: string }) => props;\n",
    );
    write(
      "parts/index.native.tsx",
      "export const P = (props: { onPress?: () => void }) => props;\n",
    );
    write("index.ts", 'export * from "./parts";\n');

    emitNativeDeclarations(folder);

    expect(read("index.d.ts")).toContain('from "./parts/index.native"');
    expect(read("parts/index.native.d.ts")).toContain("onPress");
  });

  it("drops a side-effect import of a relative file, which carries no types", () => {
    write(
      "card.tsx",
      'import "./card.block.css";\nexport type Size = "sm";\nexport const Card = () => 1;\n',
    );
    write("global.d.ts", 'declare module "*.css";\n');
    write(
      "tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          moduleResolution: "bundler",
          module: "ESNext",
          jsx: "react-jsx",
          strict: true,
        },
        files: ["global.d.ts"],
        include: ["."],
        exclude: ["dist"],
      }),
    );

    emitNativeDeclarations(folder);

    expect(read("card.d.ts")).not.toContain("card.block.css");
  });

  it("reports a tsconfig that cannot be read, not a fallback to default options", () => {
    write("tsconfig.json", "{ not json");

    expect(() => emitNativeDeclarations(folder)).toThrow(/tsconfig\.json/);
  });

  it("reads tsconfig.native.json ahead of tsconfig.json", () => {
    write(
      "tsconfig.native.json",
      JSON.stringify({
        extends: "./tsconfig.json",
        compilerOptions: { noImplicitAny: true },
        include: ["*.native.tsx", "index.ts"],
      }),
    );
    write("card.native.tsx", "export const Card = (props) => props;\n");

    expect(() => emitNativeDeclarations(folder)).toThrow(/TS7006|implicitly/);
  });

  it("fails the build on a type error in the native program", () => {
    write("card.native.tsx", 'export const Card: number = "not a number";\n');

    expect(() => emitNativeDeclarations(folder)).toThrow(
      /TS2322|not assignable/,
    );
  });
});
