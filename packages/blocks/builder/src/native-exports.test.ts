import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  nativeExportsProblem,
  nativeExportsProblems,
} from "./native-exports.js";

const RIGHT = {
  "react-native": {
    types: "./dist/native/index.d.ts",
    default: "./dist/index.native.js",
  },
  types: "./dist/index.d.ts",
  import: "./dist/index.js",
};

describe("nativeExportsProblem", () => {
  it("accepts react-native first, with the native types and the bundle", () => {
    expect(nativeExportsProblem({ exports: { ".": RIGHT } })).toBeUndefined();
  });

  it("refuses the old shape, a string react-native value after types", () => {
    const old = {
      types: "./dist/index.d.ts",
      "react-native": "./dist/index.native.js",
    };

    expect(nativeExportsProblem({ exports: { ".": old } })).toMatch(/first/);
  });

  it("refuses react-native behind types, which TypeScript would never reach, and names the fix", () => {
    const { "react-native": native, ...rest } = RIGHT;
    const problem = nativeExportsProblem({
      exports: { ".": { ...rest, "react-native": native } },
    });

    expect(problem).toMatch(/first/);
    expect(problem).toContain("./dist/native/index.d.ts");
  });

  it("refuses a react-native branch without the native types or the bundle", () => {
    const branch = (value: object) => ({
      exports: { ".": { "react-native": value } },
    });

    expect(
      nativeExportsProblem(branch({ default: "./dist/index.native.js" })),
    ).toMatch(/types/);
    expect(
      nativeExportsProblem(branch({ types: "./dist/native/index.d.ts" })),
    ).toMatch(/default/);
  });

  it("refuses exports that are not an object of conditions", () => {
    expect(nativeExportsProblem({ exports: "./dist/index.js" })).toMatch(
      /conditions/,
    );
    expect(nativeExportsProblem({})).toMatch(/conditions/);
  });
});

describe("nativeExportsProblems", () => {
  let dir: string;
  const write = (name: string, text: string) =>
    writeFileSync(join(dir, name), text);
  const manifest = (body: object) =>
    write("package.json", JSON.stringify(body));
  const withRenderer = (renderer = "thing.native.tsx") => {
    write("thing.block.ts", "export {};\n");
    write(renderer, "export {};\n");

    return [join(dir, "thing.block.ts")];
  };

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "native-exports-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("names the package.json of a package with a native renderer and the wrong exports", () => {
    manifest({
      name: "x",
      exports: {
        ".": { types: "./a.d.ts", "react-native": RIGHT["react-native"] },
      },
    });
    const problems = nativeExportsProblems(withRenderer());

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(join(dir, "package.json"));
  });

  it("finds a renderer whose name is not that of a block, and ignores the generated native module", () => {
    manifest({ name: "x", exports: { ".": { import: "./a.js" } } });

    expect(
      nativeExportsProblems(withRenderer("create-thing.native.tsx")),
    ).toHaveLength(1);

    rmSync(join(dir, "create-thing.native.tsx"));
    write("thing.block.native.ts", "export {};\n");
    expect(nativeExportsProblems(withRenderer("thing.tsx"))).toEqual([]);
  });

  it("refuses a react-native branch that names other files than the native pass writes", () => {
    const branch = {
      "react-native": {
        types: "./dist/native/idnex.d.ts",
        default: "./dist/native.js",
      },
    };

    expect(nativeExportsProblem({ exports: { ".": branch } })).toMatch(
      /index\.d\.ts/,
    );
  });

  it("takes the package from its named manifest, not a nameless nested package.json", () => {
    manifest({ name: "x", exports: { ".": { import: "./a.js" } } });
    mkdirSync(join(dir, "src"));
    writeFileSync(
      join(dir, "src/package.json"),
      JSON.stringify({ private: true }),
    );
    write("thing.native.tsx", "export {};\n");
    writeFileSync(join(dir, "src/thing.block.ts"), "export {};\n");

    expect(
      nativeExportsProblems([join(dir, "src/thing.block.ts")]),
    ).toHaveLength(1);
  });

  it("checks a package whose own settings say it is web-only, since its tsup config may still build native", () => {
    manifest({
      name: "x",
      blocks: { native: false },
      exports: { ".": { import: "./a.js" } },
    });

    expect(nativeExportsProblems(withRenderer())).toHaveLength(1);
  });

  it("refuses extra conditions inside the react-native branch, and a null branch, with a message", () => {
    const inBranch = {
      "react-native": { import: "./dist/index.js", ...RIGHT["react-native"] },
    };

    expect(nativeExportsProblem({ exports: { ".": inBranch } })).toMatch(
      /nothing else/,
    );
    expect(
      nativeExportsProblem({ exports: { ".": { "react-native": null } } }),
    ).toMatch(/must be/);
  });

  it("reports a package.json that is not valid JSON by its path, and does not skip it", () => {
    write("package.json", "{ not json");

    const problems = nativeExportsProblems(withRenderer());

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(join(dir, "package.json"));
    expect(problems[0]).toContain("not valid JSON");
  });

  it("passes a package with the right exports", () => {
    manifest({ name: "x", exports: { ".": RIGHT } });

    expect(nativeExportsProblems(withRenderer())).toEqual([]);
  });

  it("leaves out a package without a native renderer and a private app with no exports", () => {
    manifest({ name: "x", exports: { ".": { import: "./a.js" } } });
    write("thing.block.ts", "export {};\n");
    expect(nativeExportsProblems([join(dir, "thing.block.ts")])).toEqual([]);

    manifest({ name: "app", private: true });
    expect(nativeExportsProblems(withRenderer())).toEqual([]);
  });
});
