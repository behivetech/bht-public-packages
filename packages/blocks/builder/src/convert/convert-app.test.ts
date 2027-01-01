import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { convertStylesheet } from "./convert.js";
import { convertFiles, removeFolder, scratchFolder } from "./test-support.js";

const folder = scratchFolder();

afterAll(() => removeFolder(folder));

const write = (files: Readonly<Record<string, string>>): void =>
  Object.entries(files).forEach(([file, text]) => {
    mkdirSync(dirname(join(folder, file)), { recursive: true });
    writeFileSync(join(folder, file), text);
  });

describe("a kebab-case root class", () => {
  const COMPONENT = `import { getClassName } from "@behivetech/get-class-name";
import styles from "./field-error.module.scss";

interface FieldErrorProps {
  className?: string;
  message?: string;
}

export const FieldError = ({ className, message }: FieldErrorProps) => {
  const [rootClass] = getClassName({ className, rootClass: "field-error", styles });

  return <p className={rootClass}>{message}</p>;
};
`;

  it("is exported under its camelCase name, keeps the root class string, and the rewritten component imports that name", async () => {
    const result = await convertFiles(
      folder,
      {
        "field-error.module.scss": ".field-error { color: red; }\n",
        "field-error.tsx": COMPONENT,
      },
      "field-error",
    );

    expect(result.blockText).toContain(
      "export const fieldError = defineBlock(",
    );
    expect(result.blockText).toContain('defineBlock("field-error"');
    expect(result.blockText).not.toContain("const field-error");
    expect(result.componentText).toContain(
      'import { fieldError } from "./field-error.block.web";',
    );
    expect(result.componentText).toContain("useBlock(fieldError,");
    expect(result.componentText).toContain("StylesFor<typeof fieldError>");
  });

  it("finds a kebab-case root in the stylesheet when no component names it", async () => {
    write({ "bare.module.scss": ".bare-root { color: red; }\n" });

    const result = await convertStylesheet({
      stylesheet: join(folder, "bare.module.scss"),
      repoRoot: folder,
    });

    expect(result.blockText).toContain("export const bareRoot = defineBlock(");
    expect(result.blockText).toContain('defineBlock("bare-root"');
  });

  it("names a block for the last part of a namespaced root, joined in camelCase", async () => {
    const result = await convertFiles(
      folder,
      { "plain.module.scss": ".BHT__Skip-link { color: red; }\n" },
      "plain",
    );

    expect(result.blockText).toContain("export const skipLink = defineBlock(");
    expect(result.blockText).toContain('defineBlock("BHT__Skip-link"');
  });
});

describe("the app's Sass load paths", () => {
  const BOX = `.box {
  @include brand-pad;
}
`;

  it("resolves a @use that only the app's blocks.sassLoadPaths finds", async () => {
    write({
      "styled-app/package.json": JSON.stringify({
        type: "module",
        blocks: { sassLoadPaths: ["src/styles"] },
      }),
      "styled-app/src/styles/_brand.scss":
        "@mixin brand-pad { padding: 1rem; }\n",
      "styled-app/src/components/box.module.scss": `@use "brand" as *;\n${BOX}`,
    });

    const result = await convertStylesheet({
      stylesheet: join(folder, "styled-app/src/components/box.module.scss"),
      repoRoot: folder,
    });

    expect(result.blockText).toContain('padding: "1rem"');
  });

  it("does not resolve it when the app lists no load path", async () => {
    write({
      "plain-app/package.json": JSON.stringify({ type: "module" }),
      "plain-app/src/styles/_brand.scss":
        "@mixin brand-pad { padding: 1rem; }\n",
      "plain-app/src/components/box.module.scss": `@use "brand" as *;\n${BOX}`,
    });

    await expect(
      convertStylesheet({
        stylesheet: join(folder, "plain-app/src/components/box.module.scss"),
        repoRoot: folder,
      }),
    ).rejects.toThrow(/Can't find stylesheet/);
  });

  it("resolves a @behivetech package import from the app's own node_modules", async () => {
    write({
      "token-app/package.json": JSON.stringify({ type: "module" }),
      "token-app/node_modules/@behivetech/fixture-only/breakpoints.scss":
        "@mixin md { @media (min-width: 48rem) { @content; } }\n",
      "token-app/src/components/panel.module.scss": `@use "@behivetech/fixture-only/breakpoints.scss" as breakpoints;

.panel {
  display: block;

  @include breakpoints.md {
    display: flex;
  }
}
`,
    });

    const result = await convertStylesheet({
      stylesheet: join(folder, "token-app/src/components/panel.module.scss"),
      repoRoot: folder,
    });

    expect(result.blockText).toContain("export const panel = defineBlock(");
    expect(result.blockText).toContain("md:");
  });

  it("refuses a sassLoadPaths that is not a list of relative folders", async () => {
    write({
      "bad-app/package.json": JSON.stringify({
        type: "module",
        blocks: { sassLoadPaths: "src/styles" },
      }),
      "bad-app/src/a.module.scss": ".a { color: red; }\n",
    });

    await expect(
      convertStylesheet({
        stylesheet: join(folder, "bad-app/src/a.module.scss"),
        repoRoot: folder,
      }),
    ).rejects.toThrow(/sassLoadPaths/);
  });

  it("refuses an entry that leaves the package", async () => {
    write({
      "out-app/package.json": JSON.stringify({
        type: "module",
        blocks: { sassLoadPaths: ["../other/styles"] },
      }),
      "out-app/src/a.module.scss": ".a { color: red; }\n",
    });

    await expect(
      convertStylesheet({
        stylesheet: join(folder, "out-app/src/a.module.scss"),
        repoRoot: folder,
      }),
    ).rejects.toThrow(/inside the package/);
  });
});

describe("sassLoadPaths containment", () => {
  const app = (name: string, entries: unknown): string => {
    write({
      [`${name}/package.json`]: JSON.stringify({
        type: "module",
        blocks: { sassLoadPaths: entries },
      }),
      [`${name}/src/a.module.scss`]: ".a { color: red; }\n",
    });

    return join(folder, `${name}/src/a.module.scss`);
  };
  const run = (stylesheet: string) =>
    convertStylesheet({ stylesheet, repoRoot: folder });

  it("refuses an absolute path, a drive prefix and a bare ..", async () => {
    await expect(run(app("abs-app", [join(folder, "x")]))).rejects.toThrow(
      /inside the package/,
    );
    await expect(run(app("drive-app", ["D:styles"]))).rejects.toThrow(
      /inside the package/,
    );
    await expect(run(app("dots-app", [".."]))).rejects.toThrow(
      /inside the package/,
    );
  });

  it("refuses a folder that is a link out of the package", async () => {
    write({ "elsewhere/styles/_x.scss": "" });
    const stylesheet = app("link-app", ["linked"]);

    symlinkSync(
      join(folder, "elsewhere/styles"),
      join(folder, "link-app/linked"),
    );

    await expect(run(stylesheet)).rejects.toThrow(/inside the package/);
  });

  it("accepts a folder whose name starts with two dots", async () => {
    write({ "dots-ok/..styles/_p.scss": "" });
    const stylesheet = app("dots-ok", ["..styles"]);

    await expect(run(stylesheet)).resolves.toBeDefined();
  });
});

describe("a root class that is code", () => {
  const COMPONENT = (
    rootClass: string,
  ): string => `import { getClassName } from "@behivetech/get-class-name";
import styles from "./evil.module.scss";

interface EvilProps {
  className?: string;
}

export const Evil = ({ className }: EvilProps) => {
  const [rootClass] = getClassName({ className, rootClass: ${JSON.stringify(rootClass)}, styles });

  return <p className={rootClass} />;
};
`;

  it.each([
    "a = 1, b = (globalThis.pwned = 1), c",
    'a"b',
    "a`b",
    "a${b}",
    "a\nb",
  ])("is refused, never written: %j", async (rootClass) => {
    await expect(
      convertFiles(
        folder,
        {
          "evil.module.scss": ".x { color: red; }\n",
          "evil.tsx": COMPONENT(rootClass),
        },
        "evil",
      ),
    ).rejects.toThrow(/plain identifier/);
  });

  it("is refused from --root too", async () => {
    write({ "rooted.module.scss": ".x { color: red; }\n" });

    await expect(
      convertStylesheet({
        stylesheet: join(folder, "rooted.module.scss"),
        rootClass: "a = 1, b",
        repoRoot: folder,
      }),
    ).rejects.toThrow(/pass --root/);
  });

  it.each(["eval", "arguments"])(
    "suffixes %s, which is no module binding",
    async (word) => {
      const result = await convertFiles(
        folder,
        { [`${word}.module.scss`]: `.${word} { color: red; }\n` },
        word,
      );

      expect(result.blockText).toContain(
        `export const ${word}Block = defineBlock(`,
      );
    },
  );
});

describe("a custom property named like a reserved word", () => {
  it("is declared under a name that is no reserved word", async () => {
    const result = await convertFiles(
      folder,
      {
        "hooked.module.scss":
          ".hooked { color: var(--class, var(--md-sys-color-primary, #6750a4)); }\n",
      },
      "hooked",
    );

    expect(result.blockText).not.toMatch(/const class\b/);
    expect(result.blockText).toContain("classHook");
  });
});

describe("a single underscore ends no root", () => {
  it.each([".field_error", ".Field_error"])(
    "asks for --root instead of taking the part before it: %s",
    async (selector) => {
      write({ "under.module.scss": `${selector} { color: red; }\n` });

      await expect(
        convertStylesheet({
          stylesheet: join(folder, "under.module.scss"),
          repoRoot: folder,
        }),
      ).rejects.toThrow(/no root class found/);
    },
  );
});

describe("names the emitted block file declares itself", () => {
  const exportOf = async (name: string, scss: string): Promise<string> =>
    (await convertFiles(folder, { [`${name}.module.scss`]: scss }, name))
      .blockText;

  it.each([".define-block", ".DefineBlock", ".css", ".color"])(
    "gives a root %s a Block suffix",
    async (selector) => {
      const text = await exportOf(
        `own${selector.replace(/\W/g, "")}`,
        `${selector} { color: red; }\n`,
      );

      expect(text).toMatch(/export const \w+Block = defineBlock\(/);
    },
  );

  it("keeps a hook constant off defineBlock, css, tokens and the block's own name", async () => {
    const text = await exportOf(
      "hooky",
      `.primary {
  color: var(--define-block, var(--md-sys-color-primary, #6750a4));
  background: var(--css, var(--md-sys-color-surface, #fff));
  border-color: var(--tokens, var(--md-sys-color-outline, #777));
  outline-color: var(--primary, var(--md-sys-color-secondary, #615b71));
}
`,
    );

    expect(text).toContain("const defineBlockHook = hook(");
    expect(text).toContain("const cssHook = hook(");
    expect(text).toContain("const tokensHook = hook(");
    expect(text).toContain("const primaryHook = hook(");
    expect(text).toContain("export const primary = defineBlock(");
  });

  it("stops on a custom property that makes no identifier", async () => {
    await expect(
      exportOf(
        "digits",
        ".digits { color: var(--3d, var(--md-sys-color-primary, #6750a4)); }\n",
      ),
    ).rejects.toThrow(/no plain identifier/);
  });
});

describe("roots that are no safe identifier or no root", () => {
  it("suffixes a reserved word, so the export is valid", async () => {
    const result = await convertFiles(
      folder,
      { "switch.module.scss": ".switch { color: red; }\n" },
      "switch",
    );

    expect(result.blockText).toContain(
      "export const switchBlock = defineBlock(",
    );
    expect(result.blockText).toContain('defineBlock("switch"');
  });

  it("does not take the first word of an ancestor selector as the root", async () => {
    write({ "dark.module.scss": ".dark .Card { color: red; }\n" });

    await expect(
      convertStylesheet({
        stylesheet: join(folder, "dark.module.scss"),
        repoRoot: folder,
      }),
    ).rejects.toThrow(/no root class found/);
  });
});
