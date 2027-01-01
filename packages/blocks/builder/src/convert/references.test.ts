import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { referencesTo, sourcesIn, withoutComments } from "./references.js";

const repo = mkdtempSync(join(tmpdir(), "block-references-"));

afterAll(() => rmSync(repo, { recursive: true, force: true }));

writeFileSync(
  join(repo, "pnpm-workspace.yaml"),
  `packages:\n  - "packages/*/*"\n  - "apps/*"\n  - tools # one folder\n  - "!**/test/**"\ncatalog:\n  - "vendor/x"\n`,
);

const write = (path: string, text: string): string => {
  const file = join(repo, path);

  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);

  return file;
};

const sheet = write("packages/atoms/card/card.module.scss", ".Card {}\n");

write(
  "packages/atoms/card/package.json",
  '{"name":"@acme/atoms.card","files":["card.module.scss"]}\n',
);

const names = (): string[] =>
  referencesTo(sheet).map(
    ({ file, line }) => `${file.slice(repo.length + 1)}:${line}`,
  );

describe("the references to a stylesheet", () => {
  it("blanks comments and keeps the code after a comment on the same line", () => {
    expect(withoutComments('/* note */ import "./x.module.scss";')).toContain(
      "import",
    );
    expect(withoutComments("// import './x.module.scss'\ncode")).not.toContain(
      "x.module",
    );
    expect(withoutComments("/* a\nb */ x")).toBe("    \n     x");
    expect(withoutComments('a("https://x.test/y")')).toContain(
      "https://x.test/y",
    );
    expect(
      withoutComments("a { background: url(//cdn.test/x.png); } b"),
    ).toContain("cdn.test");
    expect(withoutComments('const s = "// not a comment"; x')).toContain(
      "// not a comment",
    );
    expect(withoutComments("const t = `a // b`; x")).toContain("a // b");
    expect(withoutComments("const q = 'it\\'s // ok'; x")).toContain("// ok");
    expect(withoutComments("x // gone\ny")).toBe("x \ny");
    // `/*` right after a backslash, as in a regex literal, does not start a comment, so it cannot hide an import.
    expect(
      withoutComments('const re = /\\/*x/;\nimport "./x.module.scss";'),
    ).toContain('import "./x.module.scss";');
  });

  it("keeps an import that follows a string holding a glob, whatever closes a comment later", () => {
    const text =
      'const a = import.meta.glob("./*.example.tsx");\nimport styles from "./badge.module.scss";\nconst b = import.meta.glob("./**/x.ts");\n';

    expect(withoutComments(text)).toBe(text);
    expect(
      withoutComments(
        'const g = "src/*";\nimport "./x.module.scss";\n/* end */',
      ),
    ).toContain("x.module.scss");
    // a stray quote cannot swallow the rest of the file
    expect(withoutComments('it\'s\nimport "./x.module.scss";')).toContain(
      "x.module.scss",
    );
  });

  it("finds an import written after a block comment, and ignores one that is only commented out", () => {
    write(
      "packages/atoms/card/card.tsx",
      '// import styles from "./card.module.scss";\n/* kept */ import styles from "./card.module.scss";\n',
    );

    expect(names()).toEqual(["packages/atoms/card/card.tsx:2"]);
  });

  it("finds an extensionless Sass @use and @import", () => {
    write("packages/atoms/card/card.tsx", "export {};\n");
    write(
      "packages/atoms/card/other.scss",
      '@use "./card.module";\n@import "card.module";\n',
    );

    expect(names()).toEqual([
      "packages/atoms/card/other.scss:1",
      "packages/atoms/card/other.scss:2",
    ]);
  });

  it("finds a use from another package by its published path or through the folder, and none of an unrelated name or outside the workspace's package folders", () => {
    write("vendor/x/a.scss", '@use "@acme/atoms.card/card.module.scss";\n');
    write("packages/atoms/card/other.scss", "a {}\n");
    write(
      "packages/atoms/modal/modal.module.scss",
      '@use "@acme/atoms.card/card.module.scss";\n',
    );
    write(
      "apps/site/src/page.scss",
      '@use "../../../packages/atoms/card/card.module.scss";\n',
    );
    write("apps/site/src/unrelated.scss", '@use "./discard.module.scss";\n');
    write("tools/lint/x.scss", '@use "@acme/atoms.card/card.module.scss";\n');

    expect(names()).toEqual([
      "packages/atoms/modal/modal.module.scss:1",
      "apps/site/src/page.scss:1",
      "tools/lint/x.scss:1",
    ]);
  });
});

describe("the references in test and fixture folders", () => {
  it.each(["__tests__", "__fixtures__", "__mocks__", "fixtures"])(
    "finds an import in a %s folder, which a conversion must not break",
    (folder) => {
      write("packages/atoms/card/card.tsx", "export {};\n");
      write(
        `packages/atoms/card/${folder}/card.test.tsx`,
        'import "../card.module.scss";\n',
      );

      expect(names().filter((name) => name.includes(`/${folder}/`))).toEqual([
        `packages/atoms/card/${folder}/card.test.tsx:1`,
      ]);
      rmSync(join(repo, "packages/atoms/card", folder), { recursive: true });
    },
  );
});

describe("the references in a git work tree", () => {
  it("skips the files git ignores, such as a docs index built from the guide", () => {
    const tree = mkdtempSync(join(tmpdir(), "block-references-git-"));
    const put = (path: string, text: string): string => {
      const file = join(tree, path);

      mkdirSync(join(file, ".."), { recursive: true });
      writeFileSync(file, text);

      return file;
    };

    try {
      execFileSync("git", ["-C", tree, "init", "-q"]);
      // a list the line reader cannot take (flow style): the whole root is searched
      put("pnpm-workspace.yaml", `packages: ["apps/*"]\n`);
      put(".gitignore", "generated/\n");
      const own = put("packages/atoms/badge/badge.module.scss", ".B {}\n");

      put(
        "packages/atoms/badge/package.json",
        '{"name":"@acme/atoms.badge"}\n',
      );
      put(
        "apps/docs/generated/docs.json",
        '{"example":"@acme/atoms.badge/badge.module.scss"}\n',
      );
      put("apps/docs/src/page.ts", "export const x = 1;\n");

      expect(
        referencesTo(own).map(({ file }) => file.slice(tree.length + 1)),
      ).toEqual([]);
      put("packages/atoms/badge/index.ts", 'import "./badge.module.scss";\n');
      expect(
        referencesTo(own).map(({ file }) => file.slice(tree.length + 1)),
      ).toEqual(["packages/atoms/badge/index.ts"]);
    } finally {
      rmSync(tree, { recursive: true, force: true });
    }
  });
});

describe("the source files of a package", () => {
  it("ends with two links to the folder itself, and does not follow a link to a folder", () => {
    const folder = join(repo, "loop");
    const file = write("loop/src/x.ts", "export {};\n");

    symlinkSync(".", join(folder, "src/a"), "dir");
    symlinkSync(".", join(folder, "src/b"), "dir");
    symlinkSync("../missing", join(folder, "src/gone"), "dir");

    expect(sourcesIn(folder)).toEqual([file]);
  });

  it("returns every extension a search for an import reads, markup files of other frameworks included", () => {
    const folder = join(repo, "kinds");
    const names = ["a.astro", "b.vue", "c.svelte", "d.mdx", "e.tsx"];

    names.forEach((name) => write(`kinds/${name}`, "x\n"));

    expect(sourcesIn(folder).map((file) => file.split("/").pop())).toEqual(
      expect.arrayContaining(names),
    );
  });
});

describe("the search with glob syntax the member lookup does not read", () => {
  it.each(["apps/{web,docs}", "apps/we?", "{apps,libs}/*", "apps/[w]eb"])(
    "still finds what names the stylesheet with %s in the workspace globs",
    (glob) => {
      const root = mkdtempSync(join(tmpdir(), "block-glob-"));
      const put = (path: string, text: string): string => {
        const file = join(root, path);

        mkdirSync(join(file, ".."), { recursive: true });
        writeFileSync(file, text);

        return file;
      };

      try {
        put(
          "pnpm-workspace.yaml",
          `packages:\n  - "packages/*"\n  - "${glob}"\n`,
        );
        const stylesheet = put("packages/ui/ui.module.scss", ".Ui {}\n");

        put("packages/ui/package.json", '{"name":"@x/ui"}');
        put("apps/web/package.json", '{"name":"web"}');
        put("apps/web/page.tsx", 'import "@x/ui/ui.module.scss";\n');

        expect(referencesTo(stylesheet).map(({ file }) => file)).toContain(
          join(root, "apps/web/page.tsx"),
        );
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    },
  );
});
