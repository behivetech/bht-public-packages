import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { warnInDevelopment, warnUnnamed } from "./warn.js";

/** The `esbuild` that `tsup` (a dev dependency here) is built on. */
const requireFromTsup = createRequire(
  createRequire(import.meta.url).resolve("tsup"),
);
const { buildSync } = requireFromTsup("esbuild") as {
  buildSync: (options: Record<string, unknown>) => {
    outputFiles: { text: string }[];
  };
};

/**
 * Bundles a tiny consumer that resolves an unknown variant, the way a browser app does, with
 * `process.env.NODE_ENV` replaced by `define` (as Vite, Astro and esbuild do), and runs it in a
 * context that has no `process` at all. Returns what `console.warn` received.
 */
const warningsFromBundle = (nodeEnv?: string): string[] => {
  const { outputFiles } = buildSync({
    stdin: {
      contents: `
        import { defineBlock, resolveBlock } from "./src/index.ts";
        const block = defineBlock("Demo", { opacity: 1 });
        resolveBlock(block, { nope: true });
      `,
      resolveDir: process.cwd(),
      loader: "ts",
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "neutral",
    define:
      nodeEnv === undefined
        ? {}
        : { "process.env.NODE_ENV": JSON.stringify(nodeEnv) },
  });
  const warnings: string[] = [];
  const code = outputFiles[0]?.text ?? "";

  runInNewContext(code, {
    console: { warn: (message: string) => warnings.push(message) },
  });

  return warnings;
};

describe("warnInDevelopment", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("warns in a browser bundle where NODE_ENV is replaced by a define and there is no process", () => {
    expect(warningsFromBundle("development")).toEqual([
      '[@behivetech/blocks.core] Demo has no variant "nope"; it is skipped',
    ]);
  });

  it("stays silent in a production bundle", () => {
    expect(warningsFromBundle("production")).toEqual([]);
  });

  it("does not build the message in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const message = vi.fn(() => "text");

    warnInDevelopment(message);

    expect(message).not.toHaveBeenCalled();
  });

  it("treats a missing process as production, without throwing", () => {
    expect(warningsFromBundle()).toEqual([]);
  });
});

describe("warnUnnamed", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("says in development that no name reached an element, and nothing when one did", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    [["Region"], [undefined, ["region-label"]], [null, " ", 1]].forEach(
      (candidates) => warnUnnamed("BHT__Select", candidates),
    );
    expect(warn).not.toHaveBeenCalled();
    warnUnnamed("BHT__Select", [undefined, "  ", [], 0, null]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain(
      "BHT__Select has a role that needs an accessible name",
    );
  });
});
