import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  CLIENT_DIRECTIVE,
  checkClientDirective,
  clientEntryPlugin,
  entryNames,
  isClientEntry,
} from "./client-directive.mjs";

const CODE = 'import { x } from "y";\nexport const a = x;\n';

let dirs = [];

/** A package folder in the temp dir, from a map of dist file name to contents. */
function build(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "client-directive-"));
  fs.mkdirSync(path.join(dir, "dist"));
  for (const [file, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, "dist", file), content);
  }
  dirs.push(dir);
  return dir;
}

const withDirective = `${CLIENT_DIRECTIVE}\n${CODE}`;

afterEach(() => {
  for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
  dirs = [];
});

describe("checkClientDirective", () => {
  it("passes a client package whose esm and cjs outputs both start with the directive", () => {
    const dir = build({
      "index.js": withDirective,
      "index.cjs": withDirective,
    });

    expect(() => checkClientDirective({ dir, client: true })).not.toThrow();
  });

  it("fails a client package whose cjs output lost the directive, naming the file", () => {
    const dir = build({ "index.js": withDirective, "index.cjs": CODE });

    expect(() => checkClientDirective({ dir, client: true })).toThrow(
      /dist\/index\.cjs does not start with/,
    );
  });

  it("fails a client package whose directive is not the first statement", () => {
    const late = `var a = 1;\n${CLIENT_DIRECTIVE}\n`;
    const dir = build({ "index.js": late, "index.cjs": late });

    expect(() => checkClientDirective({ dir, client: true })).toThrow(
      /dist\/index\.js does not start with/,
    );
  });

  it("passes a package that server components import when neither output has the directive", () => {
    const dir = build({ "index.js": CODE, "index.cjs": CODE });

    expect(() => checkClientDirective({ dir, client: false })).not.toThrow();
  });

  it("fails a package built without client when an output carries the directive", () => {
    const dir = build({ "index.js": withDirective, "index.cjs": CODE });

    expect(() => checkClientDirective({ dir, client: false })).toThrow(
      /dist\/index\.js starts with/,
    );
  });

  it("fails when an output was not built", () => {
    const dir = build({ "index.js": withDirective });

    expect(() => checkClientDirective({ dir, client: true })).toThrow(
      /dist\/index\.cjs was not built/,
    );
  });

  it("holds each entry of a multi-entry package to its own setting", () => {
    const server = build({
      "index.js": withDirective,
      "index.cjs": withDirective,
      "rich-text.js": CODE,
      "rich-text.cjs": CODE,
    });
    const entries = ["index", "rich-text"];

    expect(() =>
      checkClientDirective({ dir: server, client: ["index"], entries }),
    ).not.toThrow();
    expect(() =>
      checkClientDirective({ dir: server, client: true, entries }),
    ).toThrow(/dist\/rich-text\.js does not start with/);
  });
});

describe("entryNames", () => {
  it("reads the output names of tsup's three entry shapes", () => {
    expect(entryNames("src/index.ts")).toEqual(["index"]);
    expect(entryNames(["index.ts"])).toEqual(["index"]);
    expect(entryNames({ index: "index.ts", "rich-text": "x.ts" })).toEqual([
      "index",
      "rich-text",
    ]);
  });
});

describe("isClientEntry", () => {
  it("is true for every entry on true, only the listed ones on a list, none on false", () => {
    expect(isClientEntry(true, "rich-text")).toBe(true);
    expect(isClientEntry(["index"], "index")).toBe(true);
    expect(isClientEntry(["index"], "rich-text")).toBe(false);
    expect(isClientEntry(false, "index")).toBe(false);
  });
});

describe("clientEntryPlugin", () => {
  const plugin = clientEntryPlugin(["index"]);

  it("leads a listed entry chunk with the directive", () => {
    const result = plugin.renderChunk(CODE, {
      path: "dist/index.js",
      entryPoint: "index.ts",
    });

    expect(result.code.startsWith(`${CLIENT_DIRECTIVE}\n`)).toBe(true);
  });

  it("leaves another entry and a shared chunk alone", () => {
    expect(
      plugin.renderChunk(CODE, {
        path: "dist/rich-text.js",
        entryPoint: "rich-text-entry.ts",
      }),
    ).toBeUndefined();
    expect(
      plugin.renderChunk(CODE, { path: "dist/chunk-ABC.js" }),
    ).toBeUndefined();
  });
});
