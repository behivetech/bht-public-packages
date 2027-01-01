import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { runCommand } from "../convert/test-support.js";
import { foldersUnder, formatProblem, lintFolders } from "./folders.ts";
import { readLintSettings } from "./settings.ts";

const scratch = mkdtempSync(join(tmpdir(), "block-lint-"));

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const write = (path: string, text: string): void => {
  mkdirSync(dirname(join(scratch, path)), { recursive: true });
  writeFileSync(join(scratch, path), text);
};

const BLOCK = `import { defineBlock } from "@behivetech/blocks.core";

export const card = defineBlock("Card", {
  display: "flex",
  children: { title: {}, body: {} },
});
`;
const component = (children: string[]): string => `import "./card.block.css";
import { useBlock } from "@behivetech/blocks.core";
import { card } from "./card.block.web";

export const Card = ({ styles }) => {
  const [rootProps, childProps] = useBlock(card, {}, { styles });

  return (
    <div {...rootProps}>
      ${children.map((name) => `<p {...childProps("${name}")} />`).join("\n      ")}
    </div>
  );
};
`;
const NEXT = JSON.stringify({ name: "web", dependencies: { next: "^16.0.0" } });

/** The findings of `lintFolders` over every folder under the scratch root, as `folder/file rule`. */
const found = (): string[] =>
  lintFolders(foldersUnder(scratch), { root: scratch }).problems.map(
    ({ folder, file, rule }) => `${folder}/${file} ${rule}`,
  );

beforeEach(() => {
  rmSync(scratch, { recursive: true, force: true });
  mkdirSync(scratch);
});

describe("lintFolders: styles-not-passed for a block of another folder", () => {
  const importer = (
    hookCall: string,
    imports = 'import { card } from "../card/card.block.web";',
  ): string => `import { useBlock, resolveBlock } from "@behivetech/blocks.core";
${imports}

export const CardList = ({ styles }) => {
  const [rootProps] = ${hookCall};

  return <div {...rootProps} />;
};
`;

  const setup = (text: string): void => {
    write("package.json", NEXT);
    write("src/card/card.block.ts", BLOCK);
    write("src/card/card.tsx", component(["title", "body"]));
    write("src/card-list/card-list.tsx", text);
  };

  it("reports useBlock called without styles on a block imported from another folder", () => {
    setup(importer("useBlock(card, {}, {})"));

    expect(found()).toEqual(["src/card-list/card-list.tsx styles-not-passed"]);
  });

  it("reports it for a namespace import and a call with no options", () => {
    setup(
      importer(
        "useBlock(blocks.card)",
        'import * as blocks from "../card/card.block.web";',
      ),
    );

    expect(found()).toEqual(["src/card-list/card-list.tsx styles-not-passed"]);
  });

  it("reports it when the block's folder has no block file here at all", () => {
    write("package.json", NEXT);
    write("src/card-list/card-list.tsx", importer("useBlock(card, {}, {})"));

    expect(found()).toEqual(["src/card-list/card-list.tsx styles-not-passed"]);
  });

  it("does not report a call that passes styles", () => {
    setup(importer("useBlock(card, {}, { styles })"));

    expect(found()).toEqual([]);
  });

  it("reports a renamed import, and resolveBlock inside a function with props", () => {
    setup(
      importer(
        "resolveBlock(c, {})",
        'import { card as c } from "../card/card.block.web";',
      ),
    );

    expect(found()).toEqual(["src/card-list/card-list.tsx styles-not-passed"]);
  });

  it("does not report resolveBlock at the top of a module", () => {
    setup(`import { resolveBlock } from "@behivetech/blocks.core";
import { card } from "../card/card.block.web";

export const classes = resolveBlock(card, {});
`);

    expect(found()).toEqual([]);
  });

  it("does not count a type-only import as a block a hook is called with", () => {
    setup(
      importer(
        "useBlock(card, {}, {})",
        'import type { card } from "../card/card.block";',
      ),
    );

    expect(found()).toEqual([]);
  });
});

describe("lintFolders: a block used from another folder", () => {
  it("reports a block nobody imports, and an unused child, when no file anywhere uses them", () => {
    write("package.json", NEXT);
    write("src/card/card.block.ts", BLOCK);
    write("src/card/card.tsx", component(["title"]));

    expect(found()).toEqual(["src/card/card.block.ts unused-child"]);
  });

  it("counts what a file of another folder of the package asks of the block, children included", () => {
    write("package.json", NEXT);
    write("src/card/card.block.ts", BLOCK);
    write("src/card/card.tsx", component(["title"]));
    write(
      "src/lists/list.tsx",
      `import "../card/card.block.css";
import { useBlock } from "@behivetech/blocks.core";
import { card } from "../card/card.block.web";

export const List = ({ styles }) => {
  const [rootProps, childProps] = useBlock(card, {}, { styles });

  return <ul {...rootProps}><li {...childProps("body")} /></ul>;
};
`,
    );

    expect(found()).toEqual([]);
  });

  it("does not call a block unused when only another folder imports it", () => {
    write("package.json", NEXT);
    write("src/card/card.block.ts", BLOCK);
    write(
      "src/lists/list.tsx",
      `import { useBlock } from "@behivetech/blocks.core";
import { card } from "../card/card.block.web.js";

export const List = ({ styles }) => {
  const [rootProps, childProps] = useBlock(card, {}, { styles });

  return <ul {...rootProps}><li {...childProps("title")} /><li {...childProps("body")} /></ul>;
};
`,
    );

    expect(found()).toEqual([]);
  });

  it("still reports the file of the other folder that breaks a rule, in its own folder", () => {
    write("package.json", NEXT);
    write("src/card/card.block.ts", BLOCK);
    write(
      "src/lists/list.tsx",
      `import { useBlock } from "@behivetech/blocks.core";
import { card } from "../card/card.block.web";

export const List = () => {
  const [rootProps, childProps] = useBlock(card, {});

  return <ul {...rootProps} className="x"><li {...childProps("title")} /><li {...childProps("body")} /></ul>;
};
`,
    );

    // once, in its own folder: reading it for what it asks of the block adds no finding to the block's folder
    expect(found()).toEqual([
      "src/lists/list.tsx styles-not-passed",
      "src/lists/list.tsx class-outside-spread",
    ]);
  });

  it("looks at the package's own files only, not another package's", () => {
    write("package.json", JSON.stringify({ name: "workspace" }));
    write("a/package.json", JSON.stringify({ name: "a" }));
    write("b/package.json", JSON.stringify({ name: "b" }));
    write("a/card/card.block.ts", BLOCK);
    write("a/card/card.tsx", component(["title"]));
    write(
      "b/list.tsx",
      `import { useBlock } from "@behivetech/blocks.core";
import { card } from "../a/card/card.block.web";

export const List = ({ styles }) => {
  const [rootProps, childProps] = useBlock(card, {}, { styles });

  return <ul {...rootProps}><li {...childProps("body")} /></ul>;
};
`,
    );

    expect(found()).toEqual(["a/card/card.block.ts unused-child"]);
  });
});

describe("lintFolders: no block beside a route file", () => {
  const BESIDE = "card.block.ts block-beside-route";

  const routed = (folder: string): string[] => {
    write("package.json", NEXT);
    write(`${folder}/card.block.ts`, BLOCK);
    write(`${folder}/card.tsx`, component(["title", "body"]));

    return found()
      .filter((finding) => finding.endsWith("block-beside-route"))
      .map((finding) => finding.replace(`${folder}/`, ""));
  };

  it("covers src/app and src/pages of a package, and a root-level app or pages", () => {
    for (const folder of [
      "src/app/contact",
      "src/pages/x",
      "app",
      "app/(tabs)/home",
      "pages/api",
    ]) {
      expect(routed(folder), folder).toEqual([BESIDE]);
      beforeEachReset();
    }
  });

  it("leaves out src/components, a look-alike such as src/apple, and a nested components folder", () => {
    for (const folder of [
      "src/components/card",
      "src/apple",
      "src/application/card",
      "components/app",
      "lib/pages",
    ]) {
      expect(routed(folder), folder).toEqual([]);
      beforeEachReset();
    }
  });

  it("leaves out apps/platform/<app>/src/components, where the package is the app and the folder is no route", () => {
    write("apps/platform/hub/package.json", NEXT);
    write("apps/platform/hub/src/components/card/card.block.ts", BLOCK);
    write(
      "apps/platform/hub/src/components/card/card.tsx",
      component(["title", "body"]),
    );

    expect(found()).toEqual([]);
  });

  it("reports a route folder under apps/platform/<app>/src/app, from the package's root, not the repo's", () => {
    write("apps/platform/hub/package.json", NEXT);
    write("apps/platform/hub/src/app/(group)/page/card.block.ts", BLOCK);

    expect(found()).toEqual([
      "apps/platform/hub/src/app/(group)/page/card.block.ts block-beside-route",
      "apps/platform/hub/src/app/(group)/page/card.block.ts unused-block",
    ]);
  });

  it("takes a route folder only in a package that depends on Next or Expo Router", () => {
    write("package.json", JSON.stringify({ name: "library" }));
    write("src/app/card.block.ts", BLOCK);
    write("src/app/card.tsx", component(["title", "body"]));

    expect(found()).toEqual([]);
  });
});

// an `afterEach` that empties the scratch root, for the loops above that write several trees in one test
const beforeEachReset = (): void => {
  rmSync(scratch, { recursive: true, force: true });
  mkdirSync(scratch);
};

describe("lintFolders: the settings", () => {
  it("lets a package re-emit another's stylesheet only when the setting lists it", () => {
    write("package.json", JSON.stringify({ name: "workspace" }));
    write("packages/card/package.json", JSON.stringify({ name: "@acme/card" }));
    write(
      "packages/modal/package.json",
      JSON.stringify({
        name: "@acme/modal",
        dependencies: { "@acme/card": "*" },
      }),
    );
    write("packages/modal/card.block.ts", BLOCK);
    write(
      "packages/modal/modal.tsx",
      `import "@acme/card/card.block.css";\n${component(["title", "body"])}`,
    );
    const folders = [join(scratch, "packages/modal")];
    const listed = {
      crossPackageCss: {
        "@acme/modal": { "modal.tsx": ["@acme/card/card.block.css"] },
      },
      handWrittenCss: {},
    };

    expect(
      lintFolders(folders, { root: scratch }).problems.map(({ rule }) => rule),
    ).toEqual(["cross-package-css"]);
    expect(
      lintFolders(folders, { root: scratch, settings: listed }).problems,
    ).toEqual([]);
  });

  it("allows a hand-written stylesheet by its path from the root, with the reason", () => {
    write("package.json", JSON.stringify({ name: "workspace" }));
    write("src/card/card.block.ts", BLOCK);
    write("src/card/card.tsx", component(["title", "body"]));
    write("src/card/card.media.css", "@media print {}");
    const folders = [join(scratch, "src/card")];

    expect(
      lintFolders(folders, { root: scratch }).problems.map(({ rule }) => rule),
    ).toEqual(["hand-written-css"]);
    expect(
      lintFolders(folders, {
        root: scratch,
        settings: {
          crossPackageCss: {},
          handWrittenCss: { "src/card/card.media.css": "moves into the block" },
        },
      }).problems,
    ).toEqual([]);
  });

  describe("appFolders: where the project's apps are", () => {
    const EXPO = JSON.stringify({
      name: "@acme/native-test",
      dependencies: { expo: "^57.0.0" },
    });
    const APP_FOLDERS = ["apps/*", "apps/platform/*"];
    const withFolders = (appFolders?: string[]) => ({
      crossPackageCss: {},
      handWrittenCss: {},
      ...(appFolders ? { appFolders } : {}),
    });
    const lint = (appFolders?: string[]): string[] =>
      lintFolders(foldersUnder(scratch), {
        root: scratch,
        settings: withFolders(appFolders),
      }).problems.map(({ folder, file, rule }) => `${folder}/${file} ${rule}`);

    // a library that depends on Next or Expo (the repo's packages-local/platform/auth and
    // packages-local/tooling/blocks-native-test) has a folder named app, and imports another package's stylesheet
    const library = (folder: string, manifest: string): void => {
      write("package.json", JSON.stringify({ name: "workspace" }));
      write(
        "packages/card/package.json",
        JSON.stringify({ name: "@acme/card" }),
      );
      write(`${folder}/package.json`, manifest);
      write(`${folder}/app/card.block.ts`, BLOCK);
      write(
        `${folder}/app/card.tsx`,
        `import "@acme/card/card.block.css";\n${component(["title", "body"])}`,
      );
    };

    it("reads a package that depends on next as an app when the setting is left out", () => {
      library("packages-local/platform/auth", NEXT);

      expect(lint()).toEqual([
        "packages-local/platform/auth/app/card.block.ts block-beside-route",
      ]);
    });

    it("does not read packages-local/platform/auth (depends on next) as an app or its app folder as a route folder", () => {
      library("packages-local/platform/auth", NEXT);

      expect(lint(APP_FOLDERS).sort()).toEqual([
        "packages-local/platform/auth/app/card.tsx cross-package-css",
      ]);
    });

    it("does not read packages-local/tooling/blocks-native-test (depends on expo) as an app", () => {
      library("packages-local/tooling/blocks-native-test", EXPO);

      // a native-only package: its renderer importing the web module is the other rule's finding
      expect(lint(APP_FOLDERS).sort()).toEqual([
        "packages-local/tooling/blocks-native-test/app/card.tsx cross-package-css",
        "packages-local/tooling/blocks-native-test/app/card.tsx wrong-platform-module",
      ]);
    });

    it("reads apps/<app> and apps/platform/<app> as apps, route folders and all, even with no framework listed", () => {
      for (const app of ["apps/site", "apps/platform/hub"]) {
        write("package.json", JSON.stringify({ name: "workspace" }));
        write(
          "packages/card/package.json",
          JSON.stringify({ name: "@acme/card" }),
        );
        write(`${app}/package.json`, JSON.stringify({ name: "app" }));
        write(`${app}/src/app/page/card.block.ts`, BLOCK);
        write(
          `${app}/src/app/page/card.tsx`,
          `import "@acme/card/card.block.css";\n${component(["title", "body"])}`,
        );
        write(`${app}/src/components/card/card.block.ts`, BLOCK);
        write(
          `${app}/src/components/card/card.tsx`,
          `import "@acme/card/card.block.css";\n${component(["title", "body"])}`,
        );

        expect(lint(APP_FOLDERS), app).toEqual([
          `${app}/src/app/page/card.block.ts block-beside-route`,
        ]);
        beforeEachReset();
      }
    });

    it("finds the app by location, so a package.json inside a route folder hides nothing", () => {
      write("package.json", JSON.stringify({ name: "workspace" }));
      write(
        "packages/card/package.json",
        JSON.stringify({ name: "@acme/card" }),
      );
      write("apps/hub/package.json", NEXT);
      for (const folder of ["bar", "foo"]) {
        write(`apps/hub/src/app/${folder}/card.block.ts`, BLOCK);
        write(
          `apps/hub/src/app/${folder}/card.tsx`,
          component(["title", "body"]),
        );
      }
      write("apps/hub/src/app/foo/package.json", "{}");
      write("apps/hub/src/app/baz/package.json", "{ not json");
      write("apps/hub/src/app/baz/card.block.ts", BLOCK);
      write("apps/hub/src/app/baz/card.tsx", component(["title", "body"]));
      // an empty manifest added to a library folder does not make it an app either
      write("packages-local/auth/package.json", NEXT);
      write("packages-local/auth/app/x/package.json", "{}");
      write("packages-local/auth/app/x/card.block.ts", BLOCK);
      write("packages-local/auth/app/x/card.tsx", component(["title", "body"]));

      expect(
        lint(APP_FOLDERS)
          .filter((finding) => finding.endsWith("block-beside-route"))
          .sort(),
      ).toEqual([
        "apps/hub/src/app/bar/card.block.ts block-beside-route",
        "apps/hub/src/app/baz/card.block.ts block-beside-route",
        "apps/hub/src/app/foo/card.block.ts block-beside-route",
      ]);
    });

    it("matches whole folders: a * is one folder name, and a longer path is not the app", () => {
      write("package.json", JSON.stringify({ name: "workspace" }));
      write("apps/platform/hub/package.json", NEXT);
      write("apps/platform/hub/app/card.block.ts", BLOCK);
      write("apps/platform/hub/app/card.tsx", component(["title", "body"]));

      expect(lint(["apps/*"])).toEqual([]);
      expect(lint(["apps/*/*"])).toEqual([
        "apps/platform/hub/app/card.block.ts block-beside-route",
      ]);
    });

    it("is read from blocks.lint.appFolders, and a misshapen list is refused", () => {
      write(
        "package.json",
        JSON.stringify({ blocks: { lint: { appFolders: APP_FOLDERS } } }),
      );
      expect(readLintSettings(scratch).appFolders).toEqual(APP_FOLDERS);
      write(
        "package.json",
        JSON.stringify({ blocks: { lint: { appFolders: "apps/*" } } }),
      );
      expect(() => readLintSettings(scratch)).toThrow(/appFolders/);
      write(
        "package.json",
        JSON.stringify({ blocks: { lint: { appFolders: ["../apps"] } } }),
      );
      expect(() => readLintSettings(scratch)).toThrow(/appFolders/);
    });

    it("refuses an entry with an empty segment, and one nested in another's match", () => {
      for (const appFolders of [
        ["apps//*"],
        ["apps/*", "apps/*/*"],
        ["apps/platform", "apps/*/*"],
        ["apps/*", "*/*/*"],
      ]) {
        write(
          "package.json",
          JSON.stringify({ blocks: { lint: { appFolders } } }),
        );
        expect(() => readLintSettings(scratch)).toThrow(/appFolders/);
      }
      write(
        "package.json",
        JSON.stringify({
          blocks: { lint: { appFolders: ["apps/*", "apps/platform/*"] } },
        }),
      );
      expect(readLintSettings(scratch).appFolders).toEqual([
        "apps/*",
        "apps/platform/*",
      ]);
    });
  });

  it("reads them from blocks.lint of the root package.json, empty by default", () => {
    write("package.json", JSON.stringify({ name: "workspace" }));

    expect(readLintSettings(scratch)).toEqual({
      crossPackageCss: {},
      handWrittenCss: {},
      reachingSelectors: {},
    });
    write(
      "package.json",
      JSON.stringify({
        blocks: { lint: { handWrittenCss: { "a.css": "why" } } },
      }),
    );
    expect(readLintSettings(scratch).handWrittenCss).toEqual({
      "a.css": "why",
    });
  });

  it("reads reachingSelectors from blocks.lint, and refuses a shape that is not a block file with a reason", () => {
    write(
      "package.json",
      JSON.stringify({
        blocks: {
          lint: {
            reachingSelectors: {
              "src/md/md.block.ts": { reason: "engine HTML", keys: 3 },
            },
          },
        },
      }),
    );
    expect(readLintSettings(scratch).reachingSelectors).toEqual({
      "src/md/md.block.ts": { reason: "engine HTML", keys: 3 },
    });
    const good = { reason: "why", keys: 1 };

    for (const bad of [
      ["src/md/md.block.ts"],
      { "src/md/md.block.ts": "engine HTML" },
      { "src/md/md.tsx": good },
      { "src/md/md.block.ts": { reason: "", keys: 1 } },
      { "src/md/md.block.ts": { reason: "why" } },
      { "src/md/md.block.ts": { reason: "why", keys: 0 } },
      { "src/md/md.block.ts": { reason: "why", keys: 1.5 } },
      { "../md.block.ts": good },
      { "/abs/md.block.ts": good },
    ]) {
      write(
        "package.json",
        JSON.stringify({ blocks: { lint: { reachingSelectors: bad } } }),
      );
      expect(() => readLintSettings(scratch)).toThrow(/reachingSelectors/);
    }
  });

  it("fails a reachingSelectors entry for a file that is gone, and passes a listed file with a selector key", () => {
    write("package.json", JSON.stringify({ name: "workspace" }));
    write(
      "src/card/card.block.ts",
      'import { defineBlock } from "@behivetech/blocks.core";\nexport const card = defineBlock("BHT__Card", { web: { "& a": { color: "red" } } });\n',
    );
    write(
      "src/card/card.tsx",
      'import "./card.block.css";\nimport { useBlock } from "@behivetech/blocks.core";\nimport { card } from "./card.block.web";\nexport const Card = ({ styles }) => { const [r] = useBlock(card, {}, { styles }); return <div {...r} />; };\n',
    );
    const folders = foldersUnder(scratch);
    const listed = (keys = 1) => ({ reason: "engine HTML", keys });
    const rules = (
      reachingSelectors: Record<string, { reason: string; keys: number }>,
    ): string[] =>
      lintFolders(folders, {
        root: scratch,
        settings: {
          crossPackageCss: {},
          handWrittenCss: {},
          reachingSelectors,
        },
      }).problems.map(({ rule }) => rule);

    expect(rules({})).toEqual(["selector-key"]);
    expect(rules({ "src/card/card.block.ts": listed() })).toEqual([]);
    expect(
      rules({
        "src/card/card.block.ts": listed(),
        "src/gone/gone.block.ts": listed(),
      }),
    ).toEqual(["stale-reaching-selectors"]);
    expect(rules({ "src/card/card.block.ts": listed(2) })).toEqual([
      "stale-reaching-selectors",
    ]);
    // a file that exists but sits in a folder the lint never reads (dist, node_modules, a dot folder)
    write("src/dist/old.block.ts", "export {};\n");
    expect(
      rules({
        "src/card/card.block.ts": listed(),
        "src/dist/old.block.ts": listed(),
      }),
    ).toEqual(["stale-reaching-selectors"]);
  });

  it("refuses a misshapen setting and a broken package.json, instead of taking none", () => {
    write(
      "package.json",
      JSON.stringify({ blocks: { lint: { handWrittenCss: ["a.css"] } } }),
    );
    expect(() => readLintSettings(scratch)).toThrow(/handWrittenCss/);
    write(
      "package.json",
      JSON.stringify({ blocks: { lint: { crossPackageCss: { a: ["b"] } } } }),
    );
    expect(() => readLintSettings(scratch)).toThrow(/crossPackageCss/);
    write("package.json", "{ not json");
    expect(() => readLintSettings(scratch)).toThrow(/not valid JSON/);
  });
});

describe("block lint", () => {
  it("reports file, line, rule and message, and exits 1; says what it read and exits 0 when clean", async () => {
    write(
      "package.json",
      JSON.stringify({ name: "workspace", type: "module" }),
    );
    write("src/card/card.block.ts", BLOCK);
    write("src/card/card.tsx", component(["title"]));
    write("src/card/card.module.scss", ".Card {}");

    const failed = await runCommand(["lint", "."], scratch);

    expect(failed.status).toBe(1);
    expect(failed.stderr).toMatch(
      /^src\/card\/card\.block\.ts:\d+ {2}unused-child {2}no component file asks for the child "body" of Card/m,
    );
    expect(failed.stderr).toMatch(
      /src\/card\/card\.block\.ts:1 {2}scss-and-block {2}card\.module\.scss is beside this block/,
    );
    expect(failed.stderr).toMatch(/\n2 block convention problems\./);

    write("src/card/card.tsx", component(["title", "body"]));
    rmSync(join(scratch, "src/card/card.module.scss"));
    expect(await runCommand(["lint", "src"], scratch)).toEqual({
      status: 0,
      stdout: "Block conventions: 1 block file in 1 folder OK",
      stderr: "",
    });
  });

  it("walks the folders it is given, and leaves build output and fixtures alone", async () => {
    write(
      "package.json",
      JSON.stringify({ name: "workspace", type: "module" }),
    );
    write("src/card/card.block.ts", BLOCK);
    write("src/card/card.tsx", component(["title", "body"]));
    write("dist/stale.block.ts", "export const x = 1;");
    write("src/__fixtures__/broken.block.ts", "export const x = 1;");
    write(".hidden/broken.block.ts", "export const x = 1;");

    expect(
      foldersUnder(scratch).map((folder) => folder.slice(scratch.length)),
    ).toEqual(["/src/card"]);
    expect((await runCommand(["lint"], scratch)).status).toBe(0);
  });

  it("exits 2, naming it, for a folder that is not there or an option it does not have, and takes a file's folder", async () => {
    write(
      "package.json",
      JSON.stringify({ name: "workspace", type: "module" }),
    );
    write("src/card/card.block.ts", BLOCK);
    write("src/card/card.tsx", component(["title", "body"]));

    const typo = await runCommand(["lint", "scr"], scratch);

    expect([typo.status, typo.stderr]).toEqual([2, "scr does not exist"]);
    const option = await runCommand(["lint", "--foo"], scratch);

    expect([option.status, option.stderr]).toEqual([
      2,
      'block lint takes folders only, not "--foo"',
    ]);
    expect(
      await runCommand(["lint", "src/card/card.tsx"], scratch),
    ).toMatchObject({ status: 0 });
  });

  it("exits 2 with the reason when the settings cannot be read", async () => {
    write(
      "package.json",
      JSON.stringify({ blocks: { lint: { handWrittenCss: 3 } } }),
    );

    const failed = await runCommand(["lint"], scratch);

    expect(failed.status).toBe(2);
    expect(failed.stderr).toContain('"blocks"."lint"."handWrittenCss"');
  });

  it("prints a finding as folder/file:line  rule  message", () => {
    expect(
      formatProblem({
        folder: "src/card",
        file: "card.tsx",
        line: 7,
        rule: "styles-not-passed",
        message: "m",
      }),
    ).toBe("src/card/card.tsx:7  styles-not-passed  m");
  });
});

describe("lintFolders: a nested folder of a package", () => {
  const WEB_ONLY = JSON.stringify({
    name: "web-only",
    blocks: { native: false },
  });
  const NATIVE_IMPORT = 'import { card } from "./card.block.native";\n';
  const nested = (): void => {
    write("pkg/package.json", WEB_ONLY);
    write("pkg/src/inner/card.block.ts", BLOCK);
    write("pkg/src/inner/card.native.tsx", NATIVE_IMPORT);
  };
  const flagged = (): boolean =>
    found().some((line) => line.endsWith("web-only-block-in-native"));

  it("flags a native file that imports a block of a web-only package", () => {
    nested();

    expect(flagged()).toBe(true);
  });

  it("is still flagged beside a nameless package.json, a marker that is not the package", () => {
    nested();
    write("pkg/src/inner/package.json", '{"type":"module"}');

    expect(flagged()).toBe(true);
  });

  it("does not take a symlinked package.json for the package", () => {
    nested();
    write("elsewhere/package.json", '{"name":"other"}');
    symlinkSync(
      join(scratch, "elsewhere/package.json"),
      join(scratch, "pkg/src/inner/package.json"),
    );

    expect(flagged()).toBe(true);
  });

  it("gets no crossPackageCss exception: only the package's root folder has one", () => {
    const settings = {
      crossPackageCss: { modal: { "modal.tsx": ["@x/card/card.block.css"] } },
      handWrittenCss: {},
    };
    const modal = 'import "@x/card/card.block.css";\nexport const Modal = 1;\n';
    const stylesheets = (): string[] =>
      lintFolders(foldersUnder(scratch), { root: scratch, settings })
        .problems.filter(({ rule }) => rule === "cross-package-css")
        .map(({ folder, file }) => `${folder}/${file}`);

    write("pkgs/card/package.json", '{"name":"@x/card"}');
    write("pkgs/modal/package.json", '{"name":"modal"}');
    write("pkgs/modal/modal.tsx", modal);
    write("pkgs/modal/deep/modal.tsx", modal);

    expect(stylesheets()).toEqual(["pkgs/modal/deep/modal.tsx"]);
  });
});
