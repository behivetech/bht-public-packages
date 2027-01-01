import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { runCommand } from "./convert/test-support.js";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "cli.ts");
/** A hung child is killed, so a stuck run fails the test instead of holding the suite. */
const SPAWN_TIMEOUT_MS = 50_000;
const scratch = mkdtempSync(join(tmpdir(), "block-cli-"));
writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const run = (...args: string[]) => runCommand(args, scratch);

describe("the block command", () => {
  const file = join(scratch, "cli.block.ts");

  it("build writes the CSS, check passes on it and fails when it is stale", async () => {
    writeFileSync(
      file,
      `export const demo = { name: "BHT__Cli", definition: { opacity: 1 } };\n`,
    );

    const built = await run("build", ".");

    expect(built.status).toBe(0);
    expect(readFileSync(join(scratch, "cli.block.css"), "utf8")).toContain(
      ".BHT__Cli",
    );
    expect((await run("check", ".")).status).toBe(0);

    writeFileSync(join(scratch, "cli.block.css"), "/* edited by hand */\n");
    const stale = await run("check", ".");

    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain(
      "cli.block.css is not what the builder writes",
    );
  });

  it("--strict fails build and check on an accessibility warning, and watch refuses it", async () => {
    const warned = join(scratch, "warned");

    mkdirSync(warned);
    writeFileSync(
      join(warned, "warned.block.ts"),
      `export const demo = { name: "BHT__Warned", definition: { opacity: 1, states: { hover: { opacity: 0.9 } } } };\n`,
    );

    expect((await run("build", "warned")).status).toBe(0);
    expect((await run("check", "warned")).status).toBe(0);
    expect((await run("build", "--strict", "warned")).status).toBe(1);
    const strict = await run("check", "--strict", "warned");

    expect(strict.stderr).toContain("a11y/role-missing");
    expect(strict.status).toBe(1);
    expect((await run("watch", "--strict", "warned")).status).toBe(2);
  });

  it("build writes the native module beside the CSS, and check fails when it is stale or missing", async () => {
    writeFileSync(
      file,
      `export const demo = { name: "BHT__Cli", definition: { opacity: 1 } };\n`,
    );
    const native = join(scratch, "cli.block.native.ts");

    expect((await run("build", ".")).status).toBe(0);
    const text = readFileSync(native, "utf8");

    expect(text).toMatch(
      /__bhtCreateNativeBlock<\s*typeof __bht0_source\s*>\(/,
    );
    expect(text).toContain('"BHT__Cli"');
    expect((await run("check", ".")).status).toBe(0);

    writeFileSync(native, "// edited by hand\n");
    const stale = await run("check", ".");

    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain(
      "cli.block.native.ts is not what the builder writes",
    );

    rmSync(native);
    const missing = await run("check", ".");

    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain("cli.block.native.ts");
  });

  it("check fails on a .block.native.ts whose source is gone", async () => {
    const orphan = join(scratch, "sub-native");

    mkdirSync(orphan);
    writeFileSync(join(orphan, "old.block.native.ts"), "// x\n");
    const failed = await run("check", "sub-native");

    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain(
      "old.block.native.ts: there is no .block.ts beside it",
    );
  });

  it("build fails, writing neither file, when a value cannot be written on native", async () => {
    const only = join(scratch, "native-only");

    mkdirSync(only);
    writeFileSync(
      join(only, "bad.block.ts"),
      `export const demo = { name: "BHT__Bad", definition: { letterSpacing: "0.01em" } };\n`,
    );
    const failed = await run("build", "native-only");

    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain("bad.block.ts: BHT__Bad.letterSpacing");
    expect(() => readFileSync(join(only, "bad.block.css"), "utf8")).toThrow();
  });

  it("check fails on a .block.css whose source is gone", async () => {
    const orphan = join(scratch, "sub");

    mkdirSync(orphan);
    writeFileSync(join(orphan, "old.block.css"), "/* x */\n");
    const failed = await run("check", "sub");

    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain(
      "old.block.css: there is no .block.ts beside it",
    );
  });

  it("build fails with the file and the key of an invalid value", async () => {
    writeFileSync(
      file,
      `export const demo = { name: "BHT__Cli", definition: { width: "1em" } };\n`,
    );

    const failed = await run("build", ".");

    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain("cli.block.ts: BHT__Cli.width");
  });

  it(
    "prints its usage and fails for an unknown command, as a process (cli.ts sets the exit code)",
    () => {
      const unknown = spawnSync(
        process.execPath,
        ["--import", import.meta.resolve("tsx"), CLI, "nope"],
        {
          encoding: "utf8",
          timeout: SPAWN_TIMEOUT_MS,
          killSignal: "SIGKILL",
          cwd: scratch,
        },
      );

      expect(unknown.status).toBe(2);
      expect(unknown.stderr).toContain("Usage: block");
    },
    SPAWN_TIMEOUT_MS,
  );

  it(
    "names a folder that is not there and exits 2, with no stack trace, as a process",
    () => {
      const missing = spawnSync(
        process.execPath,
        [
          "--import",
          import.meta.resolve("tsx"),
          CLI,
          "check",
          "no-such-folder",
        ],
        {
          encoding: "utf8",
          timeout: SPAWN_TIMEOUT_MS,
          killSignal: "SIGKILL",
          cwd: scratch,
        },
      );

      expect(missing.status).toBe(2);
      expect(missing.stderr).toContain("no-such-folder is not a folder");
      expect(missing.stderr).not.toContain("    at ");
    },
    SPAWN_TIMEOUT_MS,
  );
});
