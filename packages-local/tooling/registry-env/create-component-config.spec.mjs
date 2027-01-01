import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const spawnSync = vi.hoisted(() => vi.fn(() => ({ status: 0 })));

vi.mock("node:child_process", async (importOriginal) => {
  const original = await importOriginal();

  return { ...original, default: { ...original, spawnSync }, spawnSync };
});

const { CLIENT_DIRECTIVE } = await import("./client-directive.mjs");
const { createComponentConfig } = await import("./index.mjs");

const CHAINED_FORMAT = "BHT_BUILD_FORMAT";
const CODE = "export const a = 1;\n";

let dirs = [];

/** A package folder whose dist/ holds index.js and index.cjs with the given text. */
const distWith = (text) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "component-config-"));
  fs.mkdirSync(path.join(dir, "dist"));
  fs.writeFileSync(path.join(dir, "dist", "index.js"), text);
  fs.writeFileSync(path.join(dir, "dist", "index.cjs"), text);
  dirs.push(dir);
  return dir;
};

beforeEach(() => {
  delete process.env[CHAINED_FORMAT];
  spawnSync.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env[CHAINED_FORMAT];
  for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
  dirs = [];
});

describe("createComponentConfig: first (cjs) pass", () => {
  it("leads a client package with the directive and keeps treeshake off whatever the package passes", () => {
    const config = createComponentConfig({ client: true, treeshake: true });

    expect(config.banner).toEqual({ js: CLIENT_DIRECTIVE });
    expect(config.treeshake).toBe(false);
    expect(config.format).toEqual(["cjs"]);
  });

  it("marks only the listed entries and keeps treeshake off for a client list", () => {
    const config = createComponentConfig({
      client: ["index"],
      treeshake: true,
    });

    expect(config.banner).toBeUndefined();
    expect(config.treeshake).toBe(false);
    expect(config.plugins.map((plugin) => plugin.name)).toContain(
      "bht-client-entry",
    );
  });

  it("emits a plain .css import to dist/index.css instead of folding it into the JavaScript", () => {
    expect(createComponentConfig().injectStyle).toBe(false);
  });

  it("changes nothing for a package that is not client", () => {
    const config = createComponentConfig({ treeshake: true });

    expect(config.banner).toBeUndefined();
    expect(config.treeshake).toBe(true);
  });

  it("rejects a banner of the package's own beside client", () => {
    expect(() =>
      createComponentConfig({ client: true, banner: { js: "// own" } }),
    ).toThrow(/client.*banner/);
  });

  it("starts the esm pass and leaves the package's own onSuccess for the last pass", async () => {
    const own = vi.fn();
    const config = createComponentConfig({ client: true, onSuccess: own });

    await config.onSuccess();

    expect(config.onSuccess).not.toBe(own);
    expect(own).not.toHaveBeenCalled();
    expect(spawnSync).toHaveBeenCalledWith(
      "tsup",
      [],
      expect.objectContaining({
        env: expect.objectContaining({ [CHAINED_FORMAT]: "esm" }),
      }),
    );
  });

  it("fails when the esm pass fails", async () => {
    spawnSync.mockReturnValueOnce({ status: 2 });

    await expect(createComponentConfig().onSuccess()).rejects.toThrow(
      /esm build exited with 2/,
    );
  });
});

describe("createComponentConfig: chained (esm) pass", () => {
  beforeEach(() => {
    process.env[CHAINED_FORMAT] = "esm";
  });

  it("applies the client options after the package's own treeshake", () => {
    const config = createComponentConfig({ client: true, treeshake: true });

    expect(config.format).toEqual(["esm"]);
    expect(config.banner).toEqual({ js: CLIENT_DIRECTIVE });
    expect(config.treeshake).toBe(false);
  });

  it("runs the package's own onSuccess once the directive check passes", async () => {
    const order = [];
    const dir = distWith(`${CLIENT_DIRECTIVE}\n${CODE}`);
    vi.spyOn(process, "cwd").mockReturnValue(dir);
    const config = createComponentConfig({
      client: true,
      onSuccess: () => order.push("own"),
    });

    await config.onSuccess();

    expect(order).toEqual(["own"]);
  });

  it("fails the build, without running the package's onSuccess, when dist lost the directive", async () => {
    const own = vi.fn();
    vi.spyOn(process, "cwd").mockReturnValue(distWith(CODE));
    const config = createComponentConfig({ client: true, onSuccess: own });

    await expect(config.onSuccess()).rejects.toThrow(/does not start with/);
    expect(own).not.toHaveBeenCalled();
  });

  it("runs the package's own onSuccess for a package that is not client", async () => {
    const own = vi.fn();
    vi.spyOn(process, "cwd").mockReturnValue(distWith(CODE));

    await createComponentConfig({ onSuccess: own }).onSuccess();

    expect(own).toHaveBeenCalledOnce();
  });
});

describe("createComponentConfig: native option", () => {
  const NATIVE = "native";

  it("builds no native bundle for a package that does not ask for one", async () => {
    process.env[CHAINED_FORMAT] = "esm";
    vi.spyOn(process, "cwd").mockReturnValue(distWith(CODE));

    await createComponentConfig().onSuccess();

    expect(spawnSync).not.toHaveBeenCalled();
  });

  it("starts the native pass after the esm pass has been checked, before the package's own onSuccess", async () => {
    process.env[CHAINED_FORMAT] = "esm";
    const order = [];

    spawnSync.mockImplementation((_command, _args, options) => {
      order.push(options.env[CHAINED_FORMAT]);

      return { status: 0 };
    });
    vi.spyOn(process, "cwd").mockReturnValue(distWith(CODE));

    await createComponentConfig({
      native: true,
      onSuccess: () => order.push("own"),
    }).onSuccess();

    expect(order).toEqual([NATIVE, "own"]);
    spawnSync.mockImplementation(() => ({ status: 0 }));
  });

  it("fails the build when the native pass fails", async () => {
    process.env[CHAINED_FORMAT] = "esm";
    spawnSync.mockReturnValueOnce({ status: 3 });
    vi.spyOn(process, "cwd").mockReturnValue(distWith(CODE));

    await expect(
      createComponentConfig({ native: true }).onSuccess(),
    ).rejects.toThrow(/native build exited with 3/);
  });

  it("builds index.native from the same index.ts, with the native extensions first and no stylesheet", () => {
    process.env[CHAINED_FORMAT] = NATIVE;
    const config = createComponentConfig({ native: true });
    const options = { resolveExtensions: [] };

    config.esbuildOptions(options);

    expect(config.entry).toEqual({ "index.native": "index.ts" });
    expect(config.format).toEqual(["esm"]);
    expect(config.dts).toBe(false);
    expect(typeof config.onSuccess).toBe("function");
    expect(config.clean).toBe(false);
    expect(options.resolveExtensions.slice(0, 4)).toEqual([
      ".native.tsx",
      ".native.ts",
      ".tsx",
      ".ts",
    ]);
    expect(config.loader).toEqual({ ".css": "empty", ".scss": "empty" });
    expect(config.plugins).toEqual([]);
    expect(config.esbuildPlugins.map((plugin) => plugin.name)).toEqual([
      "bht-native-js-specifier",
    ]);
  });

  it("keeps react, react-dom and react-native out of the native bundle", () => {
    process.env[CHAINED_FORMAT] = NATIVE;

    expect(createComponentConfig({ native: true }).external).toEqual(
      expect.arrayContaining(["react", "react-dom", "react-native"]),
    );
  });

  it("leaves the web passes' entry and extensions as they were", () => {
    process.env[CHAINED_FORMAT] = "esm";
    const config = createComponentConfig({ native: true });

    expect(config.entry).toEqual(["index.ts"]);
    expect(config.esbuildOptions).toBeUndefined();
  });

  it("keeps the output names of an object entry, with .native added", () => {
    process.env[CHAINED_FORMAT] = NATIVE;

    expect(
      createComponentConfig({
        native: true,
        entry: { "rich-text": "src/rich-text-entry.ts" },
      }).entry,
    ).toEqual({ "rich-text.native": "src/rich-text-entry.ts" });
    expect(
      createComponentConfig({ native: true, entry: { index: "src/index.ts" } })
        .entry,
    ).toEqual({ "index.native": "src/index.ts" });
  });

  describe("a list of entries", () => {
    const entry = {
      index: "index.ts",
      "rich-text": "rich-text-entry.ts",
      sanitize: "sanitize.ts",
    };

    it("builds only the entries it names, so a server-side entry gets no native bundle", () => {
      process.env[CHAINED_FORMAT] = NATIVE;

      expect(
        createComponentConfig({ native: ["index", "rich-text"], entry }).entry,
      ).toEqual({
        "index.native": "index.ts",
        "rich-text.native": "rich-text-entry.ts",
      });
    });

    it("still starts the native pass after the esm pass", async () => {
      process.env[CHAINED_FORMAT] = "esm";
      const dir = distWith(CODE);

      // the esm pass checks the web output of every entry before it starts the native pass
      for (const name of ["rich-text", "sanitize"]) {
        fs.writeFileSync(path.join(dir, "dist", `${name}.js`), CODE);
        fs.writeFileSync(path.join(dir, "dist", `${name}.cjs`), CODE);
      }
      vi.spyOn(process, "cwd").mockReturnValue(dir);
      await createComponentConfig({ native: ["index"], entry }).onSuccess();
      expect(spawnSync).toHaveBeenCalledTimes(1);
      expect(spawnSync.mock.calls[0][2].env[CHAINED_FORMAT]).toBe(NATIVE);
    });

    it("fails for an entry the package does not have, and for an empty list", () => {
      process.env[CHAINED_FORMAT] = NATIVE;

      expect(() =>
        createComponentConfig({ native: ["index", "richtext"], entry }),
      ).toThrow(/names the entry "richtext", which `entry` does not have/);
      expect(() => createComponentConfig({ native: [], entry })).toThrow(
        /`native` is an empty list/,
      );
    });

    it("names the files of a list entry by their path", () => {
      process.env[CHAINED_FORMAT] = NATIVE;

      expect(
        createComponentConfig({
          native: ["index"],
          entry: ["index.ts", "sanitize.ts"],
        }).entry,
      ).toEqual({ "index.native": "index.ts" });
    });
  });

  it("keeps the package's own define, target, noExternal, plugins, esbuildPlugins and esbuildOptions", () => {
    process.env[CHAINED_FORMAT] = NATIVE;
    const plugin = { name: "own" };
    const esbuildPlugin = { name: "own-esbuild", setup() {} };
    const own = vi.fn();
    const config = createComponentConfig({
      native: true,
      define: { A: "1" },
      target: "es2020",
      noExternal: ["x"],
      loader: { ".txt": "text" },
      plugins: [plugin],
      esbuildPlugins: [esbuildPlugin],
      esbuildOptions: own,
    });
    const options = {};

    config.esbuildOptions(options, { format: "esm" });

    expect(config.define).toEqual({ A: "1" });
    expect(config.target).toBe("es2020");
    expect(config.noExternal).toEqual(["x"]);
    expect(config.loader).toEqual({
      ".txt": "text",
      ".css": "empty",
      ".scss": "empty",
    });
    expect(config.plugins).toEqual([plugin]);
    expect(config.esbuildPlugins[0]).toBe(esbuildPlugin);
    expect(config.esbuildPlugins).toHaveLength(2);
    expect(own).toHaveBeenCalledWith(options, { format: "esm" });
    expect(options.resolveExtensions[0]).toBe(".native.tsx");
  });

  it("leaves the cjs pass the same whether or not native is set", () => {
    const off = createComponentConfig({ define: { A: "1" } });
    const on = createComponentConfig({ define: { A: "1" }, native: true });

    expect(Object.keys(on).sort()).toEqual(Object.keys(off).sort());
    expect(on.entry).toEqual(off.entry);
    expect(on.format).toEqual(off.format);
  });
});
