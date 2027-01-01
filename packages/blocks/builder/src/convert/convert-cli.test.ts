import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  PACKAGE,
  REPO,
  removeFolder,
  runCommand,
  scratchFolder,
} from "./test-support.js";

const CLI = join(PACKAGE, "src/cli.ts");
/** A hung child is killed, so a stuck run fails the test instead of holding the suite. */
const SPAWN_TIMEOUT_MS = 50_000;
const folder = scratchFolder();

afterAll(() => removeFolder(folder));

const run = (...args: string[]) => runCommand(["convert", ...args], folder);

const SCSS = `.Cli {
  display: flex;

  &__label {
    margin: 0;
  }

  &--wide {
    &.Cli {
      width: 100%;
    }
  }

  @supports (display: grid) {
    display: grid;
  }
}
`;

describe("block convert", () => {
  const sheet = join(folder, "cli.module.scss");
  const rel = "cli.module.scss";

  it("prints the block with --dry-run and writes nothing", async () => {
    writeFileSync(sheet, SCSS);
    const result = await run("--dry-run", rel);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('defineBlock("Cli"');
    expect(existsSync(join(folder, "cli.block.ts"))).toBe(false);
    expect(existsSync(sheet)).toBe(true);
  });

  it("writes the block, lists what it left with its line, and refuses to overwrite one", async () => {
    const result = await run(rel);

    expect(result.status).toBe(3);
    expect(result.stdout).toContain(
      `wrote ${rel.replace("module.scss", "block.ts")}`,
    );
    expect(result.stdout).toContain(
      `${rel}:${SCSS.split("\n").findIndex((line) => line.includes("@supports")) + 1}: left in the stylesheet: @supports (display: grid)`,
    );
    expect(result.stdout).toContain("1 rule(s) left in the stylesheet");
    expect(result.stdout).toContain("(exit 3)");
    expect(readFileSync(join(folder, "cli.block.ts"), "utf8")).toContain(
      "export const cli = defineBlock",
    );
    expect((await run(rel)).status).toBe(1);
  });

  it("writes the CSS beside the block, rewrites the component and updates the package's dependencies", async () => {
    writeFileSync(
      join(folder, "ok.module.scss"),
      ".Ok {\n  display: flex;\n}\n",
    );
    writeFileSync(
      join(folder, "ok.tsx"),
      'import { getClassName } from "@behivetech/get-class-name";\nimport styles from "./ok.module.scss";\ninterface OkProps {\n  className?: string;\n}\nexport const Ok = ({ className }: OkProps) => {\n  const [rootClass] = getClassName({ className, rootClass: "Ok", styles });\n  return <div className={rootClass} />;\n};\n',
    );
    writeFileSync(
      join(folder, "package.json"),
      '{"type":"module","dependencies":{"@behivetech/get-class-name":"workspace:*"}}',
    );
    const result = await run("ok.module.scss");
    const json = JSON.parse(
      readFileSync(join(folder, "package.json"), "utf8"),
    ) as {
      dependencies: Record<string, string>;
    };

    expect(result.status, result.stderr + result.stdout).toBe(0);
    expect(existsSync(join(folder, "ok.block.css"))).toBe(true);
    expect(readFileSync(join(folder, "ok.tsx"), "utf8")).toContain("useBlock(");
    expect(json.dependencies).toEqual({
      "@behivetech/blocks.core": expect.stringMatching(/^\^\d+\.\d+\.\d+/),
    });
    expect(result.stdout).toContain("run your package manager's install");
  });

  it("deletes the stylesheet of a whole conversion, and leaves no import of it in the package", () => {
    const named = readdirSync(folder)
      .filter((name) => /\.(tsx?|scss|css|json)$/.test(name))
      .filter((name) =>
        readFileSync(join(folder, name), "utf8")
          .split("\n")
          .some(
            (line) =>
              line.includes("ok.module.scss") &&
              !/^\s*(\/\/|\/\*|\*)/.test(line),
          ),
      );

    expect(existsSync(join(folder, "ok.module.scss"))).toBe(false);
    expect(named).toEqual([]);
  });

  it("keeps the stylesheet, and says where, while something else in the package still imports it", async () => {
    writeFileSync(
      join(folder, "kept.module.scss"),
      ".Kept {\n  display: flex;\n}\n",
    );
    writeFileSync(
      join(folder, "kept.tsx"),
      'import { getClassName } from "@behivetech/get-class-name";\nimport styles from "./kept.module.scss";\ninterface KeptProps {\n  className?: string;\n}\nexport const Kept = ({ className }: KeptProps) => {\n  const [rootClass] = getClassName({ className, rootClass: "Kept", styles });\n  return <div className={rootClass} />;\n};\n',
    );
    writeFileSync(
      join(folder, "kept.example.tsx"),
      'import "./kept.module.scss";\nexport const Example = () => null;\n',
    );
    const result = await run("kept.module.scss");

    expect(result.status).toBe(3);
    expect(existsSync(join(folder, "kept.module.scss"))).toBe(true);
    expect(result.stdout).toContain(
      "kept.example.tsx:1: left: still names kept.module.scss",
    );
  });

  it.each(["__tests__", "__fixtures__"])(
    "keeps the stylesheet while a file in a %s folder imports it",
    async (sub) => {
      const name = `in${sub.replaceAll("_", "")}`;

      writeFileSync(
        join(folder, `${name}.module.scss`),
        ".In {\n  display: flex;\n}\n",
      );
      writeFileSync(
        join(folder, `${name}.tsx`),
        `import { getClassName } from "@behivetech/get-class-name";\nimport styles from "./${name}.module.scss";\ninterface InProps {\n  className?: string;\n}\nexport const In = ({ className }: InProps) => {\n  const [rootClass] = getClassName({ className, rootClass: "In", styles });\n  return <div className={rootClass} />;\n};\n`,
      );
      mkdirSync(join(folder, sub), { recursive: true });
      writeFileSync(
        join(folder, sub, `${name}.test.tsx`),
        `import "../${name}.module.scss";\nexport {};\n`,
      );
      const result = await run(`${name}.module.scss`);

      expect(result.status).toBe(3);
      expect(existsSync(join(folder, `${name}.module.scss`))).toBe(true);
      expect(result.stdout).toContain(`${sub}/${name}.test.tsx:1: left`);
    },
  );

  const packageWith = (name: string, manifest: object): void => {
    const dir = join(folder, name);

    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ name: `@acme/${name}`, type: "module", ...manifest }),
    );
    writeFileSync(
      join(dir, `${name}.module.scss`),
      ".Pkg {\n  display: flex;\n}\n",
    );
    writeFileSync(
      join(dir, `${name}.tsx`),
      `import { getClassName } from "@behivetech/get-class-name";\nimport styles from "./${name}.module.scss";\ninterface PkgProps {\n  className?: string;\n}\nexport const Pkg = ({ className }: PkgProps) => {\n  const [rootClass] = getClassName({ className, rootClass: "Pkg", styles });\n  return <div className={rootClass} />;\n};\n`,
    );
  };
  const manifestOf = (name: string): { files?: string[] } =>
    JSON.parse(readFileSync(join(folder, name, "package.json"), "utf8")) as {
      files?: string[];
    };

  it("takes the stylesheet out of the package's files list, then deletes it, as every styled registry package needs", async () => {
    packageWith("files-pkg", {
      files: ["dist", "files-pkg.module.scss", "README.md"],
    });
    const result = await run("files-pkg/files-pkg.module.scss");

    expect(result.status, result.stderr + result.stdout).toBe(0);
    expect(existsSync(join(folder, "files-pkg/files-pkg.module.scss"))).toBe(
      false,
    );
    expect(manifestOf("files-pkg").files).toEqual([
      "dist",
      "README.md",
      "files-pkg.block.ts",
      "files-pkg.block.css",
      "files-pkg.block.web.ts",
      "files-pkg.block.native.ts",
    ]);
    expect(result.stdout).toContain("removed files-pkg.module.scss from files");
  });

  it("keeps the stylesheet, and the files list, when the package exports it, as Card does for Modal and Drawer", async () => {
    packageWith("exports-pkg", {
      files: ["dist", "exports-pkg.module.scss"],
      exports: { "./exports-pkg.module.scss": "./exports-pkg.module.scss" },
    });
    const result = await run("exports-pkg/exports-pkg.module.scss");

    expect(result.status).toBe(3);
    expect(
      existsSync(join(folder, "exports-pkg/exports-pkg.module.scss")),
    ).toBe(true);
    expect(manifestOf("exports-pkg").files).toContain(
      "exports-pkg.module.scss",
    );
    expect(result.stdout).toMatch(
      /exports-pkg\/package\.json:\d+: left: exports exports-pkg\.module\.scss/,
    );
  });

  it("does not rewrite the component when the block fails its accessibility checks", async () => {
    const component =
      'import styles from "./bad.module.scss";\nimport { getClassName } from "@behivetech/get-class-name";\nexport const Bad = () => {\n  const [rootClass] = getClassName({ rootClass: "Bad", styles });\n  return <div className={rootClass} />;\n};\n';

    writeFileSync(
      join(folder, "bad.module.scss"),
      ".Bad {\n  color: var(--md-sys-color-primary, #64558f);\n  background: var(--md-sys-color-primary, #64558f);\n}\n",
    );
    writeFileSync(join(folder, "bad.tsx"), component);
    const result = await run("bad.module.scss");

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("a11y/contrast-text");
    expect(readFileSync(join(folder, "bad.tsx"), "utf8")).toBe(component);
  });

  it("loads the converter only for the convert command", () => {
    expect(
      readFileSync(join(PACKAGE, "src/block-command.ts"), "utf8"),
    ).not.toMatch(/^import .* from "\.\/convert\//m);
  });

  it(
    "prints its usage for a file that is not a stylesheet, as a process (cli.ts passes convert on)",
    () => {
      const result = spawnSync(
        process.execPath,
        ["--import", import.meta.resolve("tsx"), CLI, "convert", "cli.tsx"],
        {
          encoding: "utf8",
          timeout: SPAWN_TIMEOUT_MS,
          killSignal: "SIGKILL",
          cwd: folder,
        },
      );

      expect(result.status).toBe(2);
      expect(result.stderr).toContain("Usage: block convert");
    },
    SPAWN_TIMEOUT_MS,
  );

  it("is where the repo root's script points", () => {
    const scripts = JSON.parse(
      readFileSync(join(REPO, "package.json"), "utf8"),
    ) as { scripts: Record<string, string> };

    expect(scripts.scripts["block:convert"]).toContain("cli.ts convert");
  });

  it("reports a Sass error with its file and line, no stack trace, and exits 1", async () => {
    writeFileSync(
      join(folder, "bad.module.scss"),
      ".Bad {\n  color: $nope;\n}\n",
    );
    const result = await run("--dry-run", "bad.module.scss");

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/^bad\.module\.scss:2: sass: /);
    expect(result.stderr).not.toContain("    at ");
  });
});
