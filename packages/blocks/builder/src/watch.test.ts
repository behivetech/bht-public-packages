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
import { afterAll, describe, expect, it } from "vitest";
import { watchBlocks } from "./watch.js";

const scratch = mkdtempSync(join(tmpdir(), "block-watch-"));
writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const source = (opacity: string): string =>
  `export const demo = { name: "BHT__Watch", definition: { opacity: ${opacity} } };\n`;

const POLL_MS = 50;
const WAIT_MS = 15_000;

/** Waits until `read()` satisfies `done`, or fails the test after `WAIT_MS`. */
const until = async (
  read: () => string,
  done: (text: string) => boolean,
): Promise<string> => {
  const deadline = Date.now() + WAIT_MS;
  let text = read();

  while (!done(text) && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    text = read();
  }

  return text;
};

describe("watch mode", () => {
  it("rewrites the CSS when a block file changes, without restarting, and survives a failing edit", async () => {
    const file = join(scratch, "watch.block.ts");
    const css = join(scratch, "watch.block.css");
    const failures: string[] = [];

    writeFileSync(file, source("1"));
    const watcher = watchBlocks([scratch], {
      built: () => undefined,
      failed: (_file, error) => failures.push(String(error)),
    });

    try {
      await watcher.ready;
      expect(readFileSync(css, "utf8")).toContain("opacity: 1;");

      writeFileSync(file, source("0.5"));
      expect(
        await until(
          () => readFileSync(css, "utf8"),
          (t) => t.includes("opacity: 0.5;"),
        ),
      ).toContain("opacity: 0.5;");

      // an edit that does not build is reported, the last good CSS stays, and the watch goes on
      writeFileSync(
        file,
        `export const demo = { name: "BHT__Watch", definition: { width: "10px" } };\n`,
      );
      await until(
        () => failures.join(),
        (t) => t.includes("width"),
      );
      expect(failures.join()).toContain("watch.block.ts: BHT__Watch.width");
      expect(readFileSync(css, "utf8")).toContain("opacity: 0.5;");

      writeFileSync(file, source("0.25"));
      expect(
        await until(
          () => readFileSync(css, "utf8"),
          (t) => t.includes("opacity: 0.25;"),
        ),
      ).toContain("opacity: 0.25;");
    } finally {
      watcher.close();
    }
  });
});

describe("what watch mode looks at", () => {
  it("ignores a save under __fixtures__, dist or a dot folder, and rebuilds the last of two quick saves", async () => {
    const root = join(scratch, "filter");
    const ignored = ["__fixtures__", "dist", ".cache"].map((dir) =>
      join(root, dir),
    );

    ignored.forEach((dir) => mkdirSync(dir, { recursive: true }));
    mkdirSync(join(root, "real"));
    const reported: string[] = [];
    const watcher = watchBlocks([root], {
      built: (file) => reported.push(file),
      failed: (file) => reported.push(file),
    });

    try {
      await watcher.ready;
      ignored.forEach((dir) =>
        writeFileSync(join(dir, "x.block.ts"), source("1")),
      );
      const real = join(root, "real", "r.block.ts");

      writeFileSync(real, source("0.1"));
      writeFileSync(real, source("0.2"));
      const css = join(root, "real", "r.block.css");

      expect(
        await until(
          () => (existsSync(css) ? readFileSync(css, "utf8") : ""),
          (t) => t.includes("opacity: 0.2;"),
        ),
      ).toContain("opacity: 0.2;");
      // give a wrongly watched save time to show up before checking
      await new Promise((resolve) => setTimeout(resolve, 500));
      expect(reported.every((file) => file === real)).toBe(true);
      ignored.forEach((dir) =>
        expect(existsSync(join(dir, "x.block.css"))).toBe(false),
      );
    } finally {
      watcher.close();
    }
  });
});

describe("watch mode and a package.json", () => {
  it("rebuilds a package's blocks when its package.json changes, so a `blocks.layer` edit is read without a restart", async () => {
    const repo = mkdtempSync(join(scratch, "layer-repo-"));
    const folder = join(repo, "packages/atoms/watched");
    const manifest = join(folder, "package.json");
    const css = join(folder, "layered.block.css");

    writeFileSync(join(repo, "pnpm-workspace.yaml"), "packages: []\n");
    writeFileSync(
      join(repo, "package.json"),
      '{"blocks":{"layers":{"bht":["packages/atoms/*"]}}}\n',
    );
    mkdirSync(folder, { recursive: true });
    writeFileSync(manifest, '{"type":"module"}\n');
    writeFileSync(join(folder, "layered.block.ts"), source("1"));
    const watcher = watchBlocks([repo], {
      built: () => undefined,
      failed: () => undefined,
    });

    try {
      await watcher.ready;
      expect(readFileSync(css, "utf8")).toContain("@layer bht {");

      writeFileSync(manifest, '{"type":"module","blocks":{"layer":false}}\n');
      expect(
        await until(
          () => readFileSync(css, "utf8"),
          (t) => !t.includes("@layer"),
        ),
      ).not.toContain("@layer");
    } finally {
      watcher.close();
    }
  });

  it("reports a package folder that is gone after its package.json changed, with no unhandled error", async () => {
    // the watched root stays; only the package under it is removed, so no file event depends on a deleted root
    const root = mkdtempSync(join(scratch, "gone-"));
    const folder = join(root, "pkg");
    const manifest = join(folder, "package.json");
    const failures: [string, string][] = [];
    const unhandled: unknown[] = [];
    const onUnhandled = (error: unknown): number => unhandled.push(error);

    mkdirSync(folder);
    writeFileSync(manifest, '{"type":"module"}\n');
    writeFileSync(join(folder, "gone.block.ts"), source("1"));
    process.on("unhandledRejection", onUnhandled);
    const watcher = watchBlocks([root], {
      built: () => undefined,
      failed: (file, error) => failures.push([file, String(error)]),
    });

    try {
      await watcher.ready;
      // the debounce is running when the folder goes, so the rescan reads a folder that is not there
      writeFileSync(manifest, '{"type":"commonjs"}\n');
      rmSync(folder, { recursive: true, force: true });

      await until(
        () => String(failures.length),
        (count) => count !== "0",
      );
      await new Promise((resolve) => setTimeout(resolve, 200));

      // the rescan's failure is keyed to the package.json; a block of the folder may fail on its own too
      const rescan = failures.filter(([file]) => file === manifest);

      expect(rescan.length).toBeGreaterThan(0);
      rescan.forEach(([, message]) =>
        expect(message).toContain("is not a folder"),
      );
      expect(unhandled).toEqual([]);
    } finally {
      watcher.close();
      process.off("unhandledRejection", onUnhandled);
    }
  });

  it("builds nothing more once the watcher is closed, even if a scan is still running", async () => {
    const folder = mkdtempSync(join(scratch, "closed-"));
    const css = join(folder, "late.block.css");
    const reported: string[] = [];

    writeFileSync(join(folder, "package.json"), '{"type":"module"}\n');
    writeFileSync(join(folder, "late.block.ts"), source("1"));
    const watcher = watchBlocks([folder], {
      built: (file) => reported.push(file),
      failed: (file) => reported.push(file),
    });

    // the first scan is still reading the folder when the watcher closes
    watcher.close();
    await watcher.ready;

    expect(reported).toEqual([]);
    expect(existsSync(css)).toBe(false);
  });
});
