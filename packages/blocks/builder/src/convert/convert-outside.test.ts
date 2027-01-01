import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { removeFolder, runCommand, scratchFolder } from "./test-support.js";

/**
 * A project that installed the packages from npm: one `package.json` of its own in a temp folder, with no
 * workspace file, no git repository and none of this repo's files around it (`scratchFolder` links only the
 * installed packages into its `node_modules`, as an install would).
 */
const folder = scratchFolder();
const run = (...args: string[]) => runCommand(["convert", ...args], folder);
const read = (file: string): string => readFileSync(join(folder, file), "utf8");

const MANIFEST = {
  name: "outside-project",
  version: "1.0.0",
  type: "module",
  dependencies: { "@behivetech/get-class-name": "^1.0.0" },
};

const SCSS = `.Badge {
  display: flex;

  &__label {
    margin: 0;
  }
}
`;

const ASYNC_COMPONENT = `import { getClassName } from "@behivetech/get-class-name";
import styles from "./badge.module.scss";

interface BadgeProps {
  className?: string;
}

export const Badge = async ({ className }: BadgeProps) => {
  const [rootClass, getChildClass] = getClassName({ className, rootClass: "Badge", styles });
  const label = await Promise.resolve("new");

  return (
    <span className={rootClass}>
      <b className={getChildClass("label")}>{label}</b>
    </span>
  );
};
`;

beforeEach(() => {
  // no git on the path: the search for what names the stylesheet must not need it
  vi.stubEnv("PATH", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(() => removeFolder(folder));

describe("block convert in a project that installed the packages from npm", () => {
  it("converts a nested component with no workspace and no git, and names no command the project lacks", async () => {
    mkdirSync(join(folder, "src/badge"), { recursive: true });
    writeFileSync(join(folder, "package.json"), JSON.stringify(MANIFEST));
    writeFileSync(join(folder, "src/badge/badge.module.scss"), SCSS);
    writeFileSync(join(folder, "src/badge/badge.tsx"), ASYNC_COMPONENT);

    const result = await run("src/badge/badge.module.scss");
    const manifest = JSON.parse(read("package.json")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    const everything = `${result.stdout}\n${result.stderr}`;

    expect(result.status, everything).toBe(0);
    expect(existsSync(join(folder, "src/badge/badge.module.scss"))).toBe(false);
    expect(existsSync(join(folder, "src/badge/badge.block.css"))).toBe(true);
    // a range that installs from npm, never one only a pnpm workspace can install
    expect(manifest.dependencies["@behivetech/blocks.core"]).toMatch(
      /^\^\d+\.\d+\.\d+/,
    );
    expect(manifest.devDependencies["@behivetech/blocks.builder"]).toMatch(
      /^\^\d+\.\d+\.\d+/,
    );
    expect(JSON.stringify(manifest)).not.toContain("workspace:");
    // the component is in a folder below the package root, and nothing else uses get-class-name
    expect(manifest.dependencies).not.toHaveProperty(
      "@behivetech/get-class-name",
    );
    expect(everything).not.toContain("pnpm");
    expect(everything).not.toContain("check:blocks");
  });

  it("keeps get-class-name while a file of another framework in the package still imports it", async () => {
    const project = scratchFolder();

    try {
      mkdirSync(join(project, "src"), { recursive: true });
      writeFileSync(join(project, "package.json"), JSON.stringify(MANIFEST));
      writeFileSync(join(project, "src/badge.module.scss"), SCSS);
      writeFileSync(
        join(project, "src/badge.tsx"),
        ASYNC_COMPONENT.replace("async ", ""),
      );
      writeFileSync(
        join(project, "src/Card.astro"),
        '---\nimport { getClassName } from "@behivetech/get-class-name";\n---\n',
      );

      const result = await runCommand(
        ["convert", "src/badge.module.scss"],
        project,
      );
      const manifest = JSON.parse(
        readFileSync(join(project, "package.json"), "utf8"),
      ) as { dependencies: Record<string, string> };

      expect(result.status, result.stdout + result.stderr).toBe(0);
      expect(manifest.dependencies).toHaveProperty(
        "@behivetech/get-class-name",
      );
    } finally {
      removeFolder(project);
    }
  });

  it.each(["helper.mts", "helper.cts", "view.jsx"])(
    "keeps get-class-name while %s in the package still imports it",
    async (file) => {
      const project = scratchFolder();

      try {
        mkdirSync(join(project, "src"), { recursive: true });
        writeFileSync(join(project, "package.json"), JSON.stringify(MANIFEST));
        writeFileSync(join(project, "src/badge.module.scss"), SCSS);
        writeFileSync(
          join(project, "src/badge.tsx"),
          ASYNC_COMPONENT.replace("async ", ""),
        );
        writeFileSync(
          join(project, "src", file),
          'import { getClassName } from "@behivetech/get-class-name";\nexport const x = getClassName;\n',
        );

        const result = await runCommand(
          ["convert", "src/badge.module.scss"],
          project,
        );
        const manifest = JSON.parse(
          readFileSync(join(project, "package.json"), "utf8"),
        ) as { dependencies: Record<string, string> };

        expect(result.status, result.stdout + result.stderr).toBe(0);
        expect(manifest.dependencies).toHaveProperty(
          "@behivetech/get-class-name",
        );
      } finally {
        removeFolder(project);
      }
    },
  );

  it("rewrites an async component with resolveBlock, as a hook cannot run there", () => {
    const component = read("src/badge/badge.tsx");

    expect(component).toMatch(
      /const \{ root: rootProps, child: childProps \} = resolveBlock\(\s*badge,/,
    );
    expect(component).toContain("import { resolveBlock, type StylesFor } from");
    expect(component).not.toContain("useBlock");
  });

  it("passes block lint, which fails a hook in an async component", async () => {
    const result = await runCommand(["lint", "src"], folder);

    expect(result.status, result.stdout + result.stderr).toBe(0);
  });
});
