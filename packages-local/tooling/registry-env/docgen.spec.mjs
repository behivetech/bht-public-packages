import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { documentPackage, publicExports } from "./docgen.mjs";

const component = (name) =>
  `export interface ${name}Props {\n  /** A label */\n  label: string;\n}\n\n/** ${name} */\nexport const ${name} = ({ label }: ${name}Props) => <span>{label}</span>;\n`;

let dirs = [];

/** A package folder in the temp dir, from a map of file name to contents. */
function fixture(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "docgen-"));
  for (const [file, content] of Object.entries(files))
    fs.writeFileSync(path.join(dir, file), content);
  dirs.push(dir);
  return dir;
}

// Every documentPackage call builds a TypeScript program (60 to 120 ms on a laptop). In the whole-repo gate, with turbo running the other packages beside it, the same calls took 1.8 to 5.2 s on the runner (the first one also pays react-docgen's warm-up: 5.9 s once), against vitest's 5 s default.
const LOADED_RUNNER_TIMEOUT_MS = 20_000;

const documented = (dir) =>
  documentPackage(dir)
    .map((doc) => doc.displayName)
    .sort();

afterEach(() => {
  for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
  dirs = [];
});

describe("publicExports", () => {
  it("returns null when the package has no index.ts", () => {
    expect(publicExports(fixture({ "a.tsx": component("A") }))).toBeNull();
  });

  it("collects named value exports by their local name and skips type-only ones", () => {
    const dir = fixture({
      "index.ts":
        'export { A, B as Bee } from "./a.js";\nexport type { AProps } from "./a.js";\nexport { type C } from "./a.js";\n',
    });
    expect([...publicExports(dir).names].sort()).toEqual(["A", "B"]);
  });

  it("resolves `export *` with or without an extension to the .tsx file", () => {
    const dir = fixture({
      "index.ts": 'export * from "./a.js";\nexport * from "./b";\n',
    });
    expect([...publicExports(dir).files].sort()).toEqual([
      path.join(dir, "a.tsx"),
      path.join(dir, "b.tsx"),
    ]);
  });
});

describe("documentPackage", { timeout: LOADED_RUNNER_TIMEOUT_MS }, () => {
  it("documents only the components index.ts exports", () => {
    const dir = fixture({
      "index.ts": 'export { Parent } from "./parent.js";\n',
      "parent.tsx": component("Parent"),
      "child.tsx": component("Child"),
    });
    expect(documented(dir)).toEqual(["Parent"]);
  });

  it("documents every component of an `export *` file", () => {
    const dir = fixture({
      "index.ts": 'export * from "./star";\n',
      "star.tsx": component("Star"),
      "child.tsx": component("Child"),
    });
    expect(documented(dir)).toEqual(["Star"]);
  });

  it("documents a component once when it has a React Native renderer beside it", () => {
    const dir = fixture({
      "index.ts": 'export { Card } from "./card";\n',
      "card.tsx": component("Card"),
      "card.native.tsx": component("Card"),
    });
    expect(documented(dir)).toEqual(["Card"]);
  });

  it("documents every component when there is no index.ts", () => {
    const dir = fixture({ "a.tsx": component("A"), "b.tsx": component("B") });
    expect(documented(dir)).toEqual(["A", "B"]);
  });

  it("documents nothing when index.ts exports no component", () => {
    const dir = fixture({
      "index.ts": "export {};\n",
      "a.tsx": component("A"),
    });
    expect(documented(dir)).toEqual([]);
  });
});
