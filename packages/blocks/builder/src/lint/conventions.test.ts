import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "vitest";
import { fileURLToPath } from "node:url";
import {
  checkBlockFolder as checkEverything,
  isAppManifest,
  isNativeOnlyManifest,
  isRouteFolder,
  type FolderContext,
} from "./conventions.ts";
import {
  BREAKPOINTS_REM,
  RESERVED_KEYS,
  SCOPE_KEYS,
} from "../../../core/src/reserved-keys.ts";

type Files = Record<string, string>;

const REPO = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "..",
  "..",
);

const BLOCK = `
  import { defineBlock } from "@behivetech/blocks.core";

  export const card = defineBlock("BHT__Card", {
    display: "flex",

    children: {
      title: { fontWeight: "600" },
      body: {},
    },

    variants: {
      padded: { padding: 16, children: { body: { padding: 8 } } },
      interactive: { states: { hover: { opacity: 0.9 } } },
    },
  });
`;

const COMPONENT = `
  import "./card.block.css";
  import { useBlock } from "@behivetech/blocks.core";
  import { card } from "./card.block.web";

  export const Card = ({ padded, interactive, className, title, children, styles }) => {
    const [rootProps, childProps] = useBlock(
      card,
      { padded, interactive },
      { className, styles },
    );

    return (
      <div {...rootProps}>
        <h3 {...childProps("title")}>{title}</h3>
        <div {...childProps("body")}>{children}</div>
      </div>
    );
  };
`;

/**
 * Every rule but `styles-not-passed`: most of these tests call `useBlock` with the shortest arguments
 * that show the thing under test, and are not about the `styles` prop. The tests of that rule use
 * `checkEverything`.
 */
const checkBlockFolder = (files: Files, context?: FolderContext) =>
  checkEverything(files, context).filter(
    ({ rule }) => rule !== "styles-not-passed",
  );

const folder = (files: Files): Files => ({
  "card.block.ts": BLOCK,
  "card.tsx": COMPONENT,
  ...files,
});
const rules = (files: Files) =>
  checkBlockFolder(files).map((problem) => problem.rule);
const everyRule = (files: Files) =>
  checkEverything(files).map((problem) => problem.rule);
const messages = (files: Files) =>
  checkBlockFolder(files).map((problem) => problem.message);
/** The component with one piece of its text replaced, which must be there. */
const component = (from: string, to: string): string => {
  assert.ok(COMPONENT.includes(from), `the component has no "${from}"`);

  return COMPONENT.replace(from, to);
};
const block = (from: string, to: string): string => {
  assert.ok(BLOCK.includes(from), `the block has no "${from}"`);

  return BLOCK.replace(from, to);
};

describe("checkBlockFolder: the accepted shape", () => {
  it("accepts a block and the component that uses all of it", () => {
    assert.deepEqual(checkBlockFolder(folder({})), []);
  });

  it("accepts a folder without blocks, whatever its components do", () => {
    assert.deepEqual(
      checkBlockFolder({
        "card.module.scss": ".Card {}",
        "card.tsx": `export const Card = () => <div className="Card" style={{}} />;`,
      }),
      [],
    );
  });

  it("accepts the repo's parity fixture, written with a computed variant key", () => {
    const fixtures = join(REPO, "packages/blocks/core/src/__fixtures__");
    // the fixture names the definition the way core's own tests do; a renderer names the module the builder wrote
    const read = (name: string) => [
      name,
      readFileSync(join(fixtures, name), "utf8").replace(
        /\.block\.js"/g,
        '.block.web"',
      ),
    ];

    assert.deepEqual(
      checkBlockFolder(
        Object.fromEntries(
          [
            "fixture-card.block.ts",
            "fixture-block-card.tsx",
            "fixture-card.tsx",
            "fixture-card-props.ts",
          ].map(read),
        ),
      ),
      [],
    );
  });

  it("reads the block through the .js and .ts forms of the import", () => {
    for (const specifier of ["./card.block.web.js", "./card.block.web.ts"]) {
      assert.deepEqual(
        checkBlockFolder(
          folder({ "card.tsx": component("./card.block.web", specifier) }),
        ),
        [],
      );
    }
  });

  it("counts the web and the native renderer together", () => {
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.tsx": component(
            `<div {...childProps("body")}>{children}</div>`,
            "",
          ),
          "card.native.tsx": component(
            `<h3 {...childProps("title")}>{title}</h3>`,
            "",
          ).replace("./card.block.web", "./card.block.native"),
        }),
      ),
      [],
    );
  });

  it("leaves the builder's generated files and the tests alone", () => {
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.block.web.ts": `export const card = { name: "BHT__Card" };`,
          "card.block.native.ts": `export const card = { name: "BHT__Card" };`,
          "card.spec.tsx": `import { card } from "./card.block.web"; <div className="x" />;`,
          "card.example.tsx": `import { Card } from "./card"; <Card className="x" />;`,
        }),
      ),
      [],
    );
  });
});

describe("checkBlockFolder: a child or variant no component uses", () => {
  it("names a child no component asks for", () => {
    const found = checkBlockFolder(
      folder({
        "card.tsx": component(
          `<div {...childProps("body")}>{children}</div>`,
          "{children}",
        ),
      }),
    );

    assert.deepEqual(
      found.map(({ file, line, rule }) => ({ file, line, rule })),
      [{ file: "card.block.ts", line: 9, rule: "unused-child" }],
    );
    assert.match(found[0]?.message ?? "", /the child "body" of BHT__Card/);
  });

  it("names a variant no component passes", () => {
    const found = checkBlockFolder(
      folder({
        "card.tsx": component("{ padded, interactive }", "{ padded }"),
      }),
    );

    assert.deepEqual(
      found.map(({ file, line, rule }) => ({ file, line, rule })),
      [{ file: "card.block.ts", line: 14, rule: "unused-variant" }],
    );
    assert.match(
      found[0]?.message ?? "",
      /the variant "interactive" of BHT__Card/,
    );
  });

  it("names every child when the component takes only the root props", () => {
    assert.deepEqual(
      rules(
        folder({
          "card.tsx": `
            import { useBlock } from "@behivetech/blocks.core";
            import { card } from "./card.block.web";

            export const Card = ({ padded, interactive }) => {
              const [rootProps] = useBlock(card, { padded, interactive });

              return <div {...rootProps} />;
            };
          `,
        }),
      ),
      ["unused-child", "unused-child"],
    );
  });

  it("does not count a use in a test or an example", () => {
    assert.deepEqual(
      rules(
        folder({
          "card.tsx": component(
            `<div {...childProps("body")}>{children}</div>`,
            "{children}",
          ),
          "card.spec.tsx": COMPONENT,
        }),
      ),
      ["unused-child"],
    );
  });

  it("reads the names of a conditional child and of a quoted or computed literal key", () => {
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.tsx": COMPONENT.replace(
            "{ padded, interactive }",
            `{ "padded": padded, ["interactive"]: interactive }`,
          )
            .replace(
              `childProps("title")`,
              `childProps(big ? "title" : "body")`,
            )
            .replace(`<div {...childProps("body")}>{children}</div>`, ""),
        }),
      ),
      [],
    );
  });

  it("takes a computed variant key when the name is written as a string in the component", () => {
    const computed = component(
      "{ padded, interactive }",
      "{ [variant]: true }",
    );

    assert.deepEqual(
      rules(folder({ "card.tsx": computed })),
      ["unused-variant", "unused-variant"],
      "nothing names them",
    );
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.tsx": `type Variant = "padded" | "interactive";\n${computed}`,
        }),
      ),
      [],
    );
  });

  it("finds the names of a computed key in a props file the component imports", () => {
    assert.deepEqual(
      rules(
        folder({
          "card.tsx": `import type { CardProps } from "./card-props.js";\n${component(
            "{ padded, interactive }",
            "{ [variant]: true }",
          )}`,
          "card-props.ts": `export interface CardProps { variant: "padded" }`,
        }),
      ),
      ["unused-variant"],
    );
  });

  it("takes a child name held in a variable when it is written as a string in the component", () => {
    const dynamic = component(`childProps("body")`, "childProps(slot)");

    assert.deepEqual(rules(folder({ "card.tsx": dynamic })), ["unused-child"]);
    assert.deepEqual(
      checkBlockFolder(
        folder({ "card.tsx": `const slot = "body";\n${dynamic}` }),
      ),
      [],
    );
  });

  it("reads resolveBlock: the result, a destructured child and a chained call", () => {
    const withResolve = (body: string) => `
      import { resolveBlock } from "@behivetech/blocks.core";
      import { card } from "./card.block.web";

      export const render = () => {
        ${body}
      };
    `;
    const cases = {
      result: `
        const resolved = resolveBlock(card, { padded: true, interactive: false });
        return [resolved.root, resolved.child("title"), resolved.child("body")];`,
      destructured: `
        const { root, child } = resolveBlock(card, { padded: true, interactive: false });
        return [root, child("title"), child("body")];`,
      chained: `
        const title = resolveBlock(card, { padded: true, interactive: false }).child("title");
        return [title, resolveBlock(card, {}).child("body")];`,
    };

    for (const [name, body] of Object.entries(cases)) {
      assert.deepEqual(
        checkBlockFolder(folder({ "card.tsx": withResolve(body) })),
        [],
        name,
      );
    }
    assert.deepEqual(
      rules(
        folder({
          "card.tsx": withResolve(
            `return resolveBlock(card, { padded: true }).root;`,
          ),
        }),
      ),
      ["unused-child", "unused-child", "unused-variant"],
    );
  });

  it("reads a block imported under another name, by default or as a namespace", () => {
    const forms: Record<string, [string, string]> = {
      renamed: [`import { card as base } from "./card.block.web";`, "base"],
      namespace: [`import * as blocks from "./card.block.web";`, "blocks.card"],
    };

    for (const [name, [line, reference]] of Object.entries(forms)) {
      const source = COMPONENT.replace(
        `import { card } from "./card.block.web";`,
        line,
      ).replace("card,\n", `${reference},\n`);

      assert.ok(source.includes(`${reference},`), name);
      assert.deepEqual(
        rules(
          folder({
            "card.tsx": source.replace("{ padded, interactive }", "{ padded }"),
          }),
        ),
        ["unused-variant"],
        name,
      );
    }
    assert.deepEqual(
      rules({
        "card.block.ts": block(
          "export const card = defineBlock",
          "export default defineBlock",
        ),
        "card.tsx": component(
          `import { card } from "./card.block.web";`,
          `import card from "./card.block.web";`,
        ).replace("{ padded, interactive }", "{ padded }"),
      }),
      ["unused-variant"],
    );
  });

  it("fails on a block no component file beside it imports", () => {
    const found = checkBlockFolder({ "card.block.ts": BLOCK });

    assert.deepEqual(
      found.map(({ rule }) => rule),
      ["unused-block"],
    );
    assert.match(found[0]?.message ?? "", /BHT__Card/);
  });

  it("does not judge the names of a block that is imported and only passed on", () => {
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.tsx": `
            import { card } from "./card.block.web";
            import { Panel } from "@behivetech/atoms.panel";

            export const Card = () => <Panel styles={card} />;
          `,
        }),
      ),
      [],
    );
  });

  it("checks each block of a file on its own", () => {
    const found = checkBlockFolder(
      folder({
        "card.block.ts": `${BLOCK}
          export const cardFooter = defineBlock("BHT__CardFooter", {
            children: { action: {} },
          });
        `,
      }),
    );

    assert.deepEqual(
      found.map(({ rule }) => rule),
      ["unused-block"],
    );
    assert.match(found[0]?.message ?? "", /BHT__CardFooter/);
  });
});

describe("checkBlockFolder: a definition built outside the defineBlock call", () => {
  const definitionRules = (source: string) =>
    rules(folder({ "card.block.ts": source })).filter(
      (rule) => rule === "definition-outside-call",
    );

  it("fails on a definition held in a variable", () => {
    const found = checkBlockFolder(
      folder({
        "card.block.ts": `
          import { defineBlock } from "@behivetech/blocks.core";

          const definition = { children: { title: {}, body: {} } };

          export const card = defineBlock("BHT__Card", definition);
        `,
      }),
    );

    assert.deepEqual(
      found.map(({ file, line, rule }) => ({ file, line, rule })),
      [{ file: "card.block.ts", line: 6, rule: "definition-outside-call" }],
    );
    assert.match(found[0]?.message ?? "", /the definition of BHT__Card/);
  });

  it("fails on a definition made by a call, a cast or a missing argument", () => {
    for (const argument of [
      ", makeDefinition()",
      ", { display: 'flex' } as const",
      "",
    ]) {
      assert.deepEqual(
        definitionRules(
          `export const card = defineBlock("BHT__Card"${argument});`,
        ),
        ["definition-outside-call"],
        argument,
      );
    }
  });

  it("fails on a spread at the root, in a set and in a child", () => {
    assert.deepEqual(definitionRules(block(`display: "flex",`, "...base,")), [
      "definition-outside-call",
    ]);
    assert.deepEqual(
      definitionRules(block("body: {},", "body: {}, ...moreChildren,")),
      ["definition-outside-call"],
    );
    assert.deepEqual(
      definitionRules(
        block(`title: { fontWeight: "600" },`, "title: { ...heading },"),
      ),
      ["definition-outside-call"],
    );
  });

  it("fails on children, variants or one of their entries built elsewhere", () => {
    assert.deepEqual(definitionRules(block("body: {},", "body: bodyStyles,")), [
      "definition-outside-call",
    ]);
    assert.deepEqual(
      definitionRules(
        block(
          "interactive: { states: { hover: { opacity: 0.9 } } },",
          "interactive: { states: hoverStates },",
        ),
      ),
      ["definition-outside-call"],
    );
    assert.deepEqual(
      definitionRules(
        `const children = {}; export const card = defineBlock("BHT__Card", { children });`,
      ),
      ["definition-outside-call"],
    );
  });

  it("fails on a computed child or variant name and on a spread inside web", () => {
    assert.deepEqual(definitionRules(block("body: {},", "[BODY]: {},")), [
      "definition-outside-call",
    ]);
    assert.deepEqual(
      definitionRules(
        block(`display: "flex",`, `web: { "& a": { ...linkReset } },`),
      ),
      ["definition-outside-call"],
    );
  });

  it("leaves style values free: a token, a constant, a shorthand", () => {
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.block.ts": block(
            `display: "flex",`,
            `backgroundColor: tokens.color.surface, gap: GAP, opacity, web: { cursor: "pointer", "@container card (min-width: 33rem)": { color: LINK } },`,
          ),
        }),
      ),
      [],
    );
  });

  it("fails on a block file that exports something that is not a block", () => {
    const exported = (source: string) =>
      rules(folder({ "card.block.ts": `${BLOCK}\n${source}` }));

    for (const source of [
      `export const raw = { name: "BHT__Raw", definition: {} };`,
      `export const GAP = 8;`,
      `export function helper() {}`,
      `export * from "./other.block.web";`,
      `const helper = 1; export { helper };`,
      `export default { name: "BHT__Raw", definition: {} };`,
    ]) {
      assert.deepEqual(exported(source), ["block-file-exports"], source);
    }
    assert.deepEqual(
      exported(`export type CardVariant = "padded"; export interface X {}`),
      [],
    );
  });

  it("fails on a block the file does not export, and takes an export list", () => {
    assert.deepEqual(
      rules(
        folder({
          "card.block.ts": block("export const card", "const card"),
        }),
      ),
      ["block-file-exports"],
    );
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.block.ts": `${block("export const card", "const card")}\nexport { card };`,
        }),
      ),
      [],
    );
  });

  it("fails on defineBlock called outside a block file", () => {
    const found = checkBlockFolder({
      "card.tsx": `
        import { defineBlock, useBlock } from "@behivetech/blocks.core";

        const card = defineBlock("BHT__Card", {});

        export const Card = () => <div {...useBlock(card, {})[0]} />;
      `,
    });

    assert.deepEqual(
      found.map(({ file, line, rule }) => ({ file, line, rule })),
      [{ file: "card.tsx", line: 4, rule: "block-outside-block-file" }],
    );
  });
});

describe("checkBlockFolder: className and style outside the spread props", () => {
  it("fails on className set on an element of a block component", () => {
    const found = checkBlockFolder(
      folder({
        "card.tsx": component(
          `<h3 {...childProps("title")}>`,
          `<h3 {...childProps("title")} className="Card__title">`,
        ),
      }),
    );

    assert.deepEqual(
      found.map(({ file, line, rule }) => ({ file, line, rule })),
      [{ file: "card.tsx", line: 15, rule: "class-outside-spread" }],
    );
    assert.match(found[0]?.message ?? "", /^className is set by hand/);
  });

  it("fails on style, on the root and on a component it renders", () => {
    assert.deepEqual(
      messages(
        folder({
          "card.tsx": component(
            "<div {...rootProps}>",
            "<div {...rootProps} style={{ gap: 8 }}><Icon className={iconClass} />",
          ),
        }),
      ).map((message) => message.split(" ")[0]),
      ["style", "className"],
    );
  });

  it("fails in a component whose block sits in another folder", () => {
    assert.deepEqual(
      rules({
        "panel.tsx": `
          import { useBlock } from "@behivetech/blocks.core";
          import { card } from "../card/card.block.web.js";

          export const Panel = () => <div className="Panel" {...useBlock(card, {})[0]} />;
        `,
      }),
      ["class-outside-spread"],
    );
  });

  it("accepts className as a prop that reaches useBlock, and rest spread on the element", () => {
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.tsx": component(
            "<div {...rootProps}>",
            "<div {...rest} {...rootProps}>",
          ),
        }),
      ),
      [],
    );
  });

  it("accepts a className given to childProps (#578), and still fails one written on the element", () => {
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.tsx": component(
            `<h3 {...childProps("title")}>`,
            `<h3 {...childProps("title", { className: column.className })}>`,
          ),
        }),
      ),
      [],
    );
    assert.deepEqual(
      rules({
        "card.tsx": component(
          `<h3 {...childProps("title")}>`,
          `<h3 {...childProps("title", { className: column.className })} className={column.className}>`,
        ),
      }),
      ["class-outside-spread"],
    );
  });
});

describe("checkBlockFolder: the styles prop", () => {
  it("fails on a useBlock call that does not pass styles", () => {
    const found = checkEverything(
      folder({
        "card.tsx": component("{ className, styles }", "{ className }"),
      }),
    );

    assert.deepEqual(
      found.map(({ file, line, rule }) => ({ file, line, rule })),
      [{ file: "card.tsx", line: 7, rule: "styles-not-passed" }],
    );
    assert.match(
      found[0]?.message ?? "",
      /without the component's `styles` prop/,
    );
  });

  it("fails on a useBlock call with no options at all", () => {
    assert.deepEqual(
      everyRule({
        "card.block.ts": BLOCK,
        "card.tsx": component("      { className, styles },\n", "").replace(
          "{ padded, interactive },",
          "{ padded, interactive }",
        ),
      }),
      ["styles-not-passed"],
    );
  });

  it("fails on a resolveBlock call that does not pass styles, an async server component's way in", () => {
    const server = (options: string) =>
      folder({
        "card.tsx": `
          import "./card.block.css";
          import { resolveBlock } from "@behivetech/blocks.core";
          import { card } from "./card.block.web";

          export const Card = async ({ padded, interactive, className, styles, title }) => {
            const { root, child } = resolveBlock(card, { padded, interactive }${options});

            return (
              <div {...root}>
                <h3 {...child("title")}>{title}</h3>
                <div {...child("body")} />
              </div>
            );
          };
        `,
      });

    const found = checkEverything(server(", { className }"));

    assert.deepEqual(
      found.map(({ file, rule }) => `${file} ${rule}`),
      ["card.tsx styles-not-passed"],
    );
    assert.match(found[0]?.message ?? "", /^resolveBlock is called without/);
    assert.deepEqual(everyRule(server(", { className, styles }")), []);
    // a helper with no props has no `styles` to pass
    assert.deepEqual(
      everyRule(
        folder({
          "card.tsx": `
            import "./card.block.css";
            import { resolveBlock } from "@behivetech/blocks.core";
            import { card } from "./card.block.web";

            export const classOf = () => {
              const { root, child } = resolveBlock(card, { padded: true, interactive: true });

              return [root.className, child("title").className, child("body").className];
            };
          `,
        }),
      ),
      [],
    );
    // a call at the top of a module (class names for a library's options) is in no component
    assert.deepEqual(
      everyRule(
        folder({
          "card.tsx": `
            import "./card.block.css";
            import { resolveBlock } from "@behivetech/blocks.core";
            import { card } from "./card.block.web";

            const { root, child } = resolveBlock(card, { padded: true, interactive: true });

            export const classes = [root.className, child("title").className, child("body").className];
          `,
        }),
      ),
      [],
    );
    assert.deepEqual(everyRule(server("")), ["styles-not-passed"]);
  });

  it("accepts styles in a spread and options held in a variable", () => {
    assert.deepEqual(
      everyRule(
        folder({
          "card.tsx": component("{ className, styles }", "{ ...options }"),
        }),
      ),
      [],
    );
    assert.deepEqual(
      everyRule(
        folder({ "card.tsx": component("{ className, styles }", "options") }),
      ),
      [],
    );
  });
});

describe("checkBlockFolder: a block and a stylesheet for one component", () => {
  it("fails on a .module.scss with the block's name beside it", () => {
    const found = checkBlockFolder(
      folder({ "card.module.scss": ".BHT__Card {}" }),
    );

    assert.deepEqual(
      found.map(({ file, line, rule }) => ({ file, line, rule })),
      [{ file: "card.block.ts", line: 1, rule: "scss-and-block" }],
    );
    assert.match(
      found[0]?.message ?? "",
      /^card\.module\.scss is beside this block/,
    );
  });

  it("fails on a block component that imports a stylesheet, whatever its name", () => {
    const found = checkBlockFolder(
      folder({
        "card.tsx": `import styles from "./card-extras.module.scss";${COMPONENT}`,
        "card-extras.module.scss": ".BHT__CardExtras {}",
      }),
    );

    assert.deepEqual(
      found.map(({ file, rule }) => ({ file, rule })),
      [{ file: "card.tsx", rule: "scss-and-block" }],
    );
  });

  it("accepts another component's stylesheet in the folder: it converts when it is touched", () => {
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card-footer.module.scss": ".BHT__CardFooter {}",
          "card-footer.tsx": `import styles from "./card-footer.module.scss"; export const CardFooter = () => <div className={styles.root} />;`,
        }),
      ),
      [],
    );
  });
});

describe("checkBlockFolder: the report", () => {
  it("lists problems by file, then by line", () => {
    const found = checkBlockFolder(
      folder({
        "card.module.scss": ".BHT__Card {}",
        "card.block.ts": block(`display: "flex",`, "...base,"),
        "card.tsx": component("{ padded, interactive }", "{ padded }").replace(
          "<div {...rootProps}>",
          `<div {...rootProps} style={x}>`,
        ),
      }),
    );

    assert.deepEqual(
      found.map(({ file, line, rule }) => `${file}:${line} ${rule}`),
      [
        "card.block.ts:1 scss-and-block",
        "card.block.ts:5 definition-outside-call",
        "card.block.ts:14 unused-variant",
        "card.tsx:14 class-outside-spread",
      ],
    );
  });
});

describe("checkBlockFolder: what it cannot follow is never unused", () => {
  const HOOK = `import { useBlock, resolveBlock } from "@behivetech/blocks.core";`;
  const IMPORT = `import { card } from "./card.block.web";`;
  /** A component file: its imports, then one function with this body. */
  const source = (body: string, imports = `${HOOK}\n${IMPORT}`) =>
    `${imports}\nexport const Card = (props) => {\n${body}\n};\n`;
  const BOTH = `<div {...rootProps}><h3 {...childProps("title")} /><p {...childProps("body")} /></div>`;
  const TITLE_ONLY = `<div {...rootProps}><h3 {...childProps("title")} /></div>`;
  const card = (body: string, imports?: string) =>
    folder({ "card.tsx": source(body, imports) });

  it("takes every variant as used when the component's props are VariantsOf the block", () => {
    const restProps = (type: string, children = BOTH) => `
      ${HOOK}
      import type { ${type.split("<")[0]?.split(".").pop()} } from "@behivetech/blocks.core";
      ${IMPORT}

      export const Card = ({ title, ...variants }: ${type}) => {
        const [rootProps, childProps] = useBlock(card, variants);

        return ${children};
      };
    `;

    for (const type of [
      "VariantsOf<typeof card>",
      "VariantProps<typeof card>",
      "Partial<Record<VariantNames<typeof card>, boolean>>",
      "Core.VariantsOf<typeof card>",
    ]) {
      assert.deepEqual(
        checkBlockFolder(folder({ "card.tsx": restProps(type) })),
        [],
        type,
      );
    }
    assert.deepEqual(
      rules(
        folder({
          "card.tsx": restProps("VariantsOf<typeof card>", TITLE_ONLY),
        }),
      ),
      ["unused-child"],
      "naming the block in a type does not pass it on: its children are still judged",
    );
  });

  it("takes every child as used when a child's name comes in as ChildNames of the block", () => {
    const slots = (type: string) => `
      ${HOOK}
      import type { ChildNames } from "@behivetech/blocks.core";
      ${IMPORT}

      export const Card = ({ slots }: { slots: ${type}[] }) => {
        const [rootProps, childProps] = useBlock(card, { padded: true, interactive: true });

        return <div {...rootProps}>{slots.map((slot) => <span key={slot} {...childProps(slot)} />)}</div>;
      };
    `;

    assert.deepEqual(
      checkBlockFolder(
        folder({ "card.tsx": slots("ChildNames<typeof card>") }),
      ),
      [],
    );
    assert.deepEqual(
      rules(folder({ "card.tsx": slots("string") })),
      ["unused-child", "unused-child"],
      "a name written nowhere in the component's files is still reported",
    );
  });

  it("finds VariantsOf in a props file that imports the block as a type", () => {
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card-props.ts": `
            import type { VariantsOf } from "@behivetech/blocks.core";
            import type { card } from "./card.block.web";

            export type CardProps = VariantsOf<typeof card> & { title: string };
          `,
          "card.tsx": source(
            `const { title, ...variants } = props;
             const [rootProps, childProps] = useBlock(card, variants);
             return ${BOTH};`,
          ),
        }),
      ),
      [],
    );
  });

  it("does not judge the variants when they come in a variable or a spread", () => {
    for (const argument of [
      "flags",
      "{ ...flags }",
      "{ padded: true, ...rest }",
    ]) {
      assert.deepEqual(
        checkBlockFolder(
          card(
            `const [rootProps, childProps] = useBlock(card, ${argument});
             return ${BOTH};`,
          ),
        ),
        [],
        argument,
      );
      assert.deepEqual(
        rules(
          card(
            `const [rootProps, childProps] = useBlock(card, ${argument});
             return ${TITLE_ONLY};`,
          ),
        ),
        ["unused-child"],
        `${argument}: the children are still read`,
      );
    }
  });

  it("does not judge the children when childProps is handed to something else", () => {
    for (const handed of [
      "renderBody(childProps)",
      "<Body childProps={childProps} />",
      "<Body {...{ childProps }} />",
    ]) {
      assert.deepEqual(
        checkBlockFolder(
          card(
            `const [rootProps, childProps] = useBlock(card, { padded: true, interactive: true });
             return <div {...rootProps}>{${handed}}</div>;`,
          ),
        ),
        [],
        handed,
      );
    }
  });

  it("follows a whole result: resolved.child, a later destructuring, the hook's tuple", () => {
    const followed = {
      "const { child } = resolved": `
        const resolved = resolveBlock(card, { padded: true, interactive: true });
        const { root, child } = resolved;
        return [root, child("title")SECOND];`,
      "tuple[1]": `
        const tuple = useBlock(card, { padded: true, interactive: true });
        return [tuple[0], tuple[1]("title")SECOND];`,
      "const [a, b] = tuple": `
        const tuple = useBlock(card, { padded: true, interactive: true });
        const [rootProps, childProps] = tuple;
        return [rootProps, childProps("title")SECOND];`,
      "useBlock(...)[1]": `
        return [useBlock(card, { padded: true, interactive: true })[1]("title")SECOND];`,
    };

    for (const [name, body] of Object.entries(followed)) {
      const second = body.includes("childProps")
        ? `, childProps("body")`
        : body.includes("child(")
          ? `, child("body")`
          : body.includes("tuple[1]")
            ? `, tuple[1]("body")`
            : `, useBlock(card, {})[1]("body")`;

      assert.deepEqual(
        checkBlockFolder(card(body.replace("SECOND", second))),
        [],
        name,
      );
      assert.deepEqual(
        rules(card(body.replace("SECOND", ""))),
        ["unused-child"],
        `${name}: a child nobody asks for is still found`,
      );
    }
  });

  it("does not judge the children when the result leaves the file", () => {
    const escapes = {
      returned: `
        const resolved = resolveBlock(card, { padded: true, interactive: true });
        return resolved;`,
      "passed on": `
        const resolved = resolveBlock(card, { padded: true, interactive: true });
        return render(resolved);`,
      "the tuple returned": `
        const tuple = useBlock(card, { padded: true, interactive: true });
        return tuple;`,
      "the call returned": `
        return useBlock(card, { padded: true, interactive: true });`,
      "child not called": `
        const resolved = resolveBlock(card, { padded: true, interactive: true });
        return items.map(resolved.child);`,
      "a rest element": `
        const [rootProps, ...others] = useBlock(card, { padded: true, interactive: true });
        return others;`,
    };

    for (const [name, body] of Object.entries(escapes)) {
      assert.deepEqual(checkBlockFolder(card(body)), [], name);
    }
  });

  it("does not judge the children of a block a custom hook returns, and still reads its variants", () => {
    const hook = (variants: string) => `
      ${HOOK}
      ${IMPORT}

      export const useCard = (padded) => useBlock(card, ${variants});
    `;
    const component = `
      import { useCard } from "./use-card";

      export const Card = ({ padded }) => {
        const [rootProps, childProps] = useCard(padded);

        return <div {...rootProps}><h3 {...childProps("title")} /></div>;
      };
    `;

    assert.deepEqual(
      checkBlockFolder(
        folder({
          "use-card.ts": hook("{ padded, interactive: false }"),
          "card.tsx": component,
        }),
      ),
      [],
    );
    assert.deepEqual(
      rules(
        folder({ "use-card.ts": hook("{ padded }"), "card.tsx": component }),
      ),
      ["unused-variant"],
    );
  });

  it("takes a block imported under any of its export names", () => {
    const twice = `${BLOCK}\nexport default card;\nexport { card as cardBlock };`;
    const body = `
      const [rootProps, childProps] = useBlock(card, { padded: true, interactive: true });
      return ${BOTH};`;

    for (const line of [
      `import card from "./card.block.web";`,
      `import { card } from "./card.block.web";`,
      `import { cardBlock as card } from "./card.block.web";`,
      `import { default as card } from "./card.block.web";`,
    ]) {
      assert.deepEqual(
        checkBlockFolder({
          "card.block.ts": twice,
          "card.tsx": source(body, `${HOOK}\n${line}`),
        }),
        [],
        line,
      );
    }
    assert.deepEqual(
      rules({
        "card.block.ts": twice,
        "card.tsx": source(
          `const [rootProps] = useBlock(card, { padded: true });
           return <div {...rootProps} />;`,
          `${HOOK}\nimport card from "./card.block.web";`,
        ),
        "card.native.tsx": source(
          `const [rootProps, childProps] = useBlock(card, { padded: true });
           return <div {...rootProps}><h3 {...childProps("title")} /></div>;`,
        ).replace("./card.block.web", "./card.block.native"),
      }),
      ["unused-child", "unused-variant"],
      "the two names are one block: what either importer uses counts, and the rest is found",
    );
  });

  it("refuses a block import that is not a relative path, and judges nothing through it", () => {
    for (const specifier of [
      "@/components/card/card.block.web",
      "~/card/card.block.web.js",
      "src/components/card/card.block.web.ts",
    ]) {
      const found = checkBlockFolder(
        card(
          `const [rootProps] = useBlock(card, {});
           return <div {...rootProps} />;`,
          `${HOOK}\nimport { card } from "${specifier}";`,
        ),
      );

      assert.deepEqual(
        found.map(({ file, line, rule }) => ({ file, line, rule })),
        [{ file: "card.tsx", line: 2, rule: "block-import-path" }],
        specifier,
      );
      assert.match(
        found[0]?.message ?? "",
        /import a block as \.\/name\.block$/,
      );
    }
  });

  it("still holds a component with such an import to the spread props", () => {
    assert.deepEqual(
      rules(
        card(
          `return <div className="Card" />;`,
          `import { card } from "@/components/card/card.block.web";`,
        ),
      ),
      ["block-import-path", "class-outside-spread"],
    );
  });

  it("does not judge the names of a block that is also passed on", () => {
    for (const passed of [
      "<Inner block={card} />",
      "<Inner styles={card} />",
      "{renderInner(card)}",
      "{useInner({ block: card })}",
    ]) {
      assert.deepEqual(
        checkBlockFolder(
          card(
            `const [rootProps] = useBlock(card, { padded: true });
             return <div {...rootProps}>${passed}</div>;`,
          ),
        ),
        [],
        passed,
      );
    }
    assert.deepEqual(
      checkBlockFolder(
        folder({
          "card.tsx": source(
            `const [rootProps] = useBlock(card, { padded: true });
             return <div {...rootProps} />;`,
          ),
          "card-inner.tsx": source(`return <Inner block={card} />;`),
        }),
      ),
      [],
      "passed on by another file of the folder",
    );
  });

  it("does not take a type-only import for a use of the block", () => {
    for (const line of [
      `import type { card } from "./card.block.web";`,
      `import { type card } from "./card.block.web";`,
      `import type * as blocks from "./card.block.web";`,
    ]) {
      assert.deepEqual(
        rules({
          "card.block.ts": BLOCK,
          "card.tsx": `${line}\nimport type styles from "./card.module.scss";\nexport const Card = () => <div className="Card" style={{}} />;`,
        }),
        ["unused-block"],
        `${line}: no class-outside-spread, no scss-and-block, and the block is still unused`,
      );
    }
  });

  it("follows the hook under another name", () => {
    const forms = {
      [`import { useBlock as ub } from "@behivetech/blocks.core";`]: "ub",
      [`import * as B from "@behivetech/blocks.core";`]: "B.useBlock",
      [`import { resolveBlock as rb } from "@behivetech/blocks.core";`]: "rb",
    };

    for (const [line, hook] of Object.entries(forms)) {
      const read = hook === "rb" ? `.child("title")` : `[1]("title")`;

      assert.deepEqual(
        messages(
          card(
            `return ${hook}(card, { padded: true })${read};`,
            `${line}\n${IMPORT}`,
          ),
        ).map((message) => /"(\w+)"/.exec(message)?.[1]),
        ["body", "interactive"],
        hook,
      );
    }
  });

  it("does not judge a block given to a hook it does not know", () => {
    assert.deepEqual(
      checkBlockFolder(
        card(
          `const [rootProps] = useBrandBlock(card, { padded: true });
           return <div {...rootProps} />;`,
        ),
      ),
      [],
    );
  });
});

describe("checkBlockFolder: class-outside-spread, the edges", () => {
  const withElement = (element: string) =>
    folder({
      "card.tsx": COMPONENT.replace(
        `<h3 {...childProps("title")}>{title}</h3>`,
        `<h3 {...childProps("title")}>{title}</h3>${element}`,
      ),
    });

  it("accepts a prop named style that holds a string", () => {
    for (const element of [
      `<FormattedNumber value={1} style="currency" />`,
      `<FormattedNumber value={1} style={"percent"} />`,
      `<FormattedNumber {...{ value: 1, style: "unit" }} />`,
    ]) {
      assert.deepEqual(checkBlockFolder(withElement(element)), [], element);
    }
  });

  it("fails on a style that is not a string, and on className whatever it holds", () => {
    for (const element of [
      `<i style={{ gap: 8 }} />`,
      `<i style={styles} />`,
      `<i style />`,
      `<i className={childProps("body").className} />`,
      `<Icon className="Card__icon" />`,
    ]) {
      assert.deepEqual(
        rules(withElement(element)),
        ["class-outside-spread"],
        element,
      );
    }
  });

  it("fails on a spread object that sets className or style", () => {
    assert.deepEqual(
      messages(
        withElement(
          `<i {...{ className: "Card__icon" }} /><i {...{ style: { gap: 8 }, id }} /><i {...{ className }} />`,
        ),
      ).map((message) => message.split(" ")[0]),
      ["className", "style", "className"],
    );
  });
});

describe("checkBlockFolder: class-outside-spread, an object built before it is spread", () => {
  // the object is built above the return and spread (or returned by a helper) below it
  const spreading = (statements: string, element: string) =>
    folder({
      "card.tsx": COMPONENT.replace(
        "    return (",
        `    ${statements}\n    return (`,
      ).replace(
        `<h3 {...childProps("title")}>{title}</h3>`,
        `<h3 {...childProps("title")}>{title}</h3>${element}`,
      ),
    });

  it("fails on a style or a className built in a variable and spread", () => {
    for (const [statements, element] of [
      [`const extra = { style: { gap: 8 } };`, `<i {...extra} />`],
      [`const extra = { className: "Card__icon" };`, `<i {...extra} />`],
      [`const extra = { ...rootProps, style: images };`, `<i {...extra} />`],
      [
        `const base = { style: images }; const extra = { ...base };`,
        `<i {...extra} />`,
      ],
      [`const extra = open ? { style: images } : {};`, `<i {...extra} />`],
      [`const extra = ({ style: images });`, `<i {...extra} />`],
    ]) {
      assert.deepEqual(
        rules(spreading(statements ?? "", element ?? "")),
        ["class-outside-spread"],
        statements,
      );
    }
  });

  it("fails on a style or a className returned by a helper of the file and spread", () => {
    for (const statements of [
      `const extra = () => ({ className: "Card__icon" });`,
      `const extra = (id) => { return { id, style: images }; };`,
      `function extra() { return { className: childProps("body").className }; }`,
    ]) {
      assert.deepEqual(
        rules(spreading(statements, `<i {...extra()} />`)),
        ["class-outside-spread"],
        statements,
      );
    }
  });

  it("accepts a native file's flat style, a call on the props' own style, and still finds one written by hand", () => {
    const native = (statements: string, element: string) =>
      folder({
        "card.native.tsx": COMPONENT.replace(
          "./card.block.web",
          "./card.block.native",
        )
          .replace("    return (", `    ${statements}\n    return (`)
          .replace(
            `<h3 {...childProps("title")}>{title}</h3>`,
            `<h3 {...childProps("title")}>{title}</h3>${element}`,
          ),
      });

    for (const statements of [
      `const flat = { ...rootProps, style: StyleSheet.flatten(rootProps.style) };`,
      `const flat = { ...rootProps, style: StyleSheet.flatten(rootProps.style as StyleProp<ViewStyle>) };`,
      `const flatStyle = StyleSheet.flatten(childProps("title").style);\n    const flat = { ...rootProps, style: flatStyle };`,
      `const flat = { ...rootProps, style: StyleSheet.flatten([rootProps.style, rootProps.style]) };`,
      `const title = childProps("title");\n    const flat = { ...rootProps, style: StyleSheet.flatten(title.style) };`,
    ]) {
      assert.deepEqual(
        rules(native(statements, `<i {...flat} />`)),
        [],
        statements,
      );
    }
    // a hand-written object, in place or through a variable, is found in a native file
    for (const statements of [
      `const flatRoot = { ...rootProps, style: { backgroundColor: "red" } };`,
      `const own = { backgroundColor: "red" };\n    const flatRoot = { ...rootProps, style: own };`,
      `const flatRoot = { ...rootProps, style: StyleSheet.flatten({ backgroundColor: "red" }) };`,
      `const flatRoot = { ...rootProps, className: "Card__icon" };`,
      `const flatRoot = { ...rootProps, style: StyleSheet.flatten([rootProps.style, { backgroundColor: "red" }]) };`,
      `const flatRoot = { ...rootProps, style: StyleSheet.compose(rootProps.style, { backgroundColor: "red" }) };`,
      `const custom = { style: { backgroundColor: "red" } };\n    const flatRoot = { ...rootProps, style: StyleSheet.flatten(custom.style) };`,
      `const flatRoot = { ...rootProps, style: StyleSheet.flatten(other.style) };`,
      `const addRed = (s) => [s, { backgroundColor: "red" }];\n    const flatRoot = { ...rootProps, style: addRed(rootProps.style) };`,
    ]) {
      assert.deepEqual(
        rules(native(statements, `<i {...flatRoot} />`)),
        ["class-outside-spread"],
        statements,
      );
    }
    // the same call in a web file is still found
    assert.deepEqual(
      rules(
        spreading(
          `const flat = { ...rootProps, style: StyleSheet.flatten(rootProps.style) };`,
          `<i {...flat} />`,
        ),
      ),
      ["class-outside-spread"],
    );
  });

  it("accepts a spread of what useBlock and childProps return, of a rest and of a helper that sets neither", () => {
    for (const [statements, element] of [
      [`const body = childProps("body");`, `<i {...body} />`],
      [`const extra = { id: "x", role: "note" };`, `<i {...extra} />`],
      [`const extra = () => ({ id: "x" });`, `<i {...extra()} />`],
      [``, `<i {...rest} />`],
      [``, `<i {...childProps("body", { vars: { image } })} />`],
    ]) {
      assert.deepEqual(
        rules(spreading(statements ?? "", element ?? "")),
        [],
        `${statements} ${element}`,
      );
    }
  });
});

describe("checkBlockFolder: a number as a key", () => {
  it("says it is a number, not that it is computed", () => {
    const found = checkBlockFolder(
      folder({ "card.block.ts": BLOCK.replace("body: {},", "0: {},") }),
    ).filter((problem) => problem.rule === "definition-outside-call");

    assert.equal(found.length, 1);
    assert.match(
      found[0]?.message ?? "",
      /^"0" is a number, and a name is a word;/,
    );
    assert.match(
      checkBlockFolder(
        folder({ "card.block.ts": BLOCK.replace("body: {},", "[BODY]: {},") }),
      ).find((problem) => problem.rule === "definition-outside-call")
        ?.message ?? "",
      /^"\[BODY\]" is a computed name;/,
    );
  });
});

describe("the reserved keys", () => {
  it("are the keys the root may carry, so a node cannot be given one the check does not read", () => {
    // `unless` is carried by a state entry only, never by a node
    assert.deepEqual(
      [...SCOPE_KEYS.root].sort(),
      RESERVED_KEYS.filter((key) => key !== "unless").sort(),
    );
  });

  it("name the breakpoints of breakpoints.scss, in rem, smallest first", () => {
    const scss = readFileSync(
      join(REPO, "packages/tokens/breakpoints.scss"),
      "utf8",
    );
    const fromScss = [...scss.matchAll(/^\$breakpoint-(\w+): (\d+)rem;/gm)].map(
      (match) => [match[1] === "2xl" ? "xxl" : match[1], Number(match[2])],
    );
    assert.deepEqual(Object.entries(BREAKPOINTS_REM), fromScss);
  });
});

describe("checkBlockFolder: packaging", () => {
  const WEB_ONLY = JSON.stringify({
    name: "@behivetech/atoms.card",
    blocks: { native: false },
  });
  const NATIVE = `
    import { useBlock } from "@behivetech/blocks.core/native";
    import { card } from "./card.block.native";

    export const Card = ({ styles }) => {
      const [rootProps] = useBlock(card, {}, { styles });

      return <View {...rootProps} />;
    };
  `;
  // The workspace packages of the registry, in more than one scope (the second one here is `@behivetech-ui`)
  const WORKSPACE = new Set([
    "@behivetech/atoms.card",
    "@bht-component-registry/b",
    "@behivetech-ui/atoms.b",
  ]);
  const knownPackages = (name: string) =>
    WORKSPACE.has(name) ? { name } : undefined;
  const rulesOf = (
    files: Files,
    context: FolderContext = { workspacePackage: knownPackages },
  ) =>
    checkBlockFolder(files, context)
      .filter(({ rule }) =>
        [
          "web-only-block-in-native",
          "cross-package-css",
          "unreadable-package-json",
        ].includes(rule),
      )
      .map(({ file, rule, message }) => ({ file, rule, message }));

  it("refuses to read a package stylesheet import with no workspace resolver, instead of passing it", () => {
    assert.throws(
      () =>
        checkBlockFolder({
          "card.block.ts": BLOCK,
          "card.tsx": `import "@behivetech/atoms.card/card.block.css";\n${COMPONENT}`,
        }),
      /needs context\.workspacePackage/,
    );
    assert.deepEqual(
      rulesOf({
        "card.block.ts": BLOCK,
        "card.tsx": `import "@behivetech/atoms.card/card.block.css";\n${COMPONENT}`,
      }).map(({ rule }) => rule),
      ["cross-package-css"],
    );
  });

  it("fails a native file that imports a block of a web-only package, naming the block", () => {
    const found = rulesOf({
      "card.block.ts": BLOCK,
      "card.tsx": COMPONENT,
      "card.native.tsx": NATIVE,
      "package.json": WEB_ONLY,
    });

    assert.equal(found.length, 1);
    assert.equal(found[0]?.file, "card.native.tsx");
    assert.equal(found[0]?.rule, "web-only-block-in-native");
    assert.match(found[0]?.message ?? "", /BHT__Card/);
  });

  it("passes the same native file in a package that ships native", () => {
    assert.deepEqual(
      rulesOf({
        "card.block.ts": BLOCK,
        "card.tsx": COMPONENT,
        "card.native.tsx": NATIVE,
        "package.json": JSON.stringify({ name: "@behivetech/atoms.card" }),
      }),
      [],
    );
  });

  it("fails a component importing another package's block stylesheet that is not listed", () => {
    const found = rulesOf({
      "card.block.ts": BLOCK,
      "card.tsx": `import "@behivetech/atoms.card/card.block.css";\n${COMPONENT}`,
      "package.json": JSON.stringify({ name: "@behivetech/atoms.panel" }),
    });

    assert.equal(found.length, 1);
    assert.equal(found[0]?.rule, "cross-package-css");
    assert.match(found[0]?.message ?? "", /owner's decision/);
  });

  it("fails a noExternal entry for another package's block stylesheet that is not listed", () => {
    const found = rulesOf({
      "tsup.config.ts": `export default createComponentConfig({ noExternal: ["@behivetech/atoms.card/card.block.css"] });`,
      "package.json": JSON.stringify({ name: "@behivetech/atoms.panel" }),
    });

    assert.equal(found.length, 1);
    assert.match(found[0]?.message ?? "", /noExternal/);
  });

  it("fails a package stylesheet import that is not a block stylesheet", () => {
    [
      "@behivetech/atoms.card/styles.css",
      "@behivetech/atoms.card/card.module.scss",
    ].forEach((specifier) => {
      const found = rulesOf({
        "panel.tsx": `import "${specifier}";\nexport const A = 1;`,
        "package.json": JSON.stringify({ name: "@behivetech/atoms.panel" }),
      });

      assert.equal(found.length, 1);
      assert.equal(found[0]?.rule, "cross-package-css");
    });
  });

  it("fails a noExternal entry naming another package's styles.css", () => {
    const found = rulesOf({
      "tsup.config.ts": `export default createComponentConfig({ noExternal: ["@behivetech/atoms.card/styles.css"] });`,
      "package.json": JSON.stringify({ name: "@behivetech/atoms.panel" }),
    });

    assert.equal(found.length, 1);
    assert.match(found[0]?.message ?? "", /noExternal/);
  });

  it("leaves apps out of the stylesheet rule", () => {
    assert.deepEqual(
      rulesOf(
        {
          "layout.tsx": `import "@behivetech/atoms.card/styles.css";\nexport const A = 1;`,
          "tsup.config.ts": `export default { noExternal: ["@behivetech/atoms.card/styles.css"] };`,
          "package.json": JSON.stringify({ name: "the-behive" }),
        },
        { inApp: true },
      ),
      [],
    );
  });

  it("fails a native file importing a web-only workspace package", () => {
    const workspacePackage = (name: string) =>
      name === "@behivetech/atoms.link" ? { blocks: { native: false } } : {};
    const files = (specifier: string) => ({
      "card.native.tsx": `import { Link } from "${specifier}";\nexport const A = Link;`,
      "package.json": JSON.stringify({ name: "@behivetech/molecules.card" }),
    });
    const found = rulesOf(files("@behivetech/atoms.link"), {
      workspacePackage,
    });

    assert.equal(found.length, 1);
    assert.equal(found[0]?.rule, "web-only-block-in-native");
    assert.match(found[0]?.message ?? "", /@behivetech\/atoms\.link/);
    assert.equal(
      rulesOf(files("@behivetech/atoms.link/sub"), { workspacePackage }).length,
      1,
    );
    assert.deepEqual(
      rulesOf(files("@behivetech/atoms.button"), { workspacePackage }),
      [],
    );
  });

  describe("a web-only package behind an export, a dependency or a type", () => {
    const LINK = { name: "@behivetech/atoms.link", blocks: { native: false } };
    const ICON = {
      name: "@behivetech/icons.arrow-left",
      dependencies: { "@behivetech/icons.base": "workspace:^" },
    };
    const BASE = { name: "@behivetech/icons.base", blocks: { native: false } };
    const BUTTON = { name: "@behivetech/atoms.button", dependencies: {} };
    const workspacePackage = (name: string) =>
      ({
        "@behivetech/atoms.link": LINK,
        "@behivetech/icons.arrow-left": ICON,
        "@behivetech/icons.base": BASE,
        "@behivetech/atoms.button": BUTTON,
      })[name];
    const native = (text: string) => ({
      "card.native.tsx": text,
      "package.json": JSON.stringify({ name: "@behivetech/molecules.card" }),
    });
    const flagged = (text: string) =>
      rulesOf(native(text), { workspacePackage }).filter(
        ({ rule }) => rule === "web-only-block-in-native",
      );

    it("fails an `export ... from` of a web-only package, in each of its forms", () => {
      [
        'export { Link } from "@behivetech/atoms.link";',
        'export * from "@behivetech/atoms.link";',
        'export * as Links from "@behivetech/atoms.link";',
        'export {\n  Link,\n} from "@behivetech/atoms.link/sub";',
      ].forEach((text) => {
        assert.equal(flagged(text).length, 1, text);
      });
    });

    it("fails a package that is web-only through its direct dependencies, and names the dependency", () => {
      const found = flagged(
        'import { ArrowLeftIcon } from "@behivetech/icons.arrow-left";',
      );

      assert.equal(found.length, 1);
      assert.match(found[0]?.message ?? "", /@behivetech\/icons\.arrow-left/);
      assert.match(
        found[0]?.message ?? "",
        /dependency @behivetech\/icons\.base/,
      );
      assert.equal(
        flagged('export { ArrowLeftIcon } from "@behivetech/icons.arrow-left";')
          .length,
        1,
      );
    });

    it("passes a package that ships native and has no web-only dependency", () => {
      assert.deepEqual(
        flagged(
          'import { Button } from "@behivetech/atoms.button";\nexport { Button } from "@behivetech/atoms.button";',
        ),
        [],
      );
    });

    it("skips `import type` and `export type`", () => {
      assert.deepEqual(
        flagged(
          [
            'import type { LinkProps } from "@behivetech/atoms.link";',
            'export type { LinkProps } from "@behivetech/atoms.link";',
            'export type * from "@behivetech/atoms.link";',
            'import type { IconProps } from "@behivetech/icons.arrow-left";',
          ].join("\n"),
        ),
        [],
      );
    });

    it("skips a package that ships a native entry of its own, whatever it depends on", () => {
      const withNative = (extra: Record<string, unknown>) => (name: string) =>
        name === "@behivetech/atoms.notice"
          ? {
              name,
              dependencies: { "@behivetech/icons.base": "workspace:^" },
              ...extra,
            }
          : workspacePackage(name);
      const text = 'import { Notice } from "@behivetech/atoms.notice";';

      [
        { exports: { ".": { "react-native": "./dist/index.native.js" } } },
        { "react-native": "./dist/index.native.js" },
      ].forEach((extra: Record<string, unknown>) => {
        assert.deepEqual(
          rulesOf(native(text), { workspacePackage: withNative(extra) }),
          [],
        );
      });
      assert.equal(
        rulesOf(native(text), { workspacePackage: withNative({}) }).length,
        1,
      );
    });

    it("treats an import list of only `type` elements as type-only, and a mixed one as a value import", () => {
      assert.deepEqual(
        flagged('import { type LinkProps } from "@behivetech/atoms.link";'),
        [],
      );
      assert.equal(
        flagged(
          'import { Link, type LinkProps } from "@behivetech/atoms.link";',
        ).length,
        1,
      );
      assert.deepEqual(
        flagged('export { type LinkProps } from "@behivetech/atoms.link";'),
        [],
      );
    });

    it("does not read a regex literal or a string as a comment", () => {
      assert.equal(
        flagged(
          'const re = /\\/*/;\nconst s = "// x";\nimport { Link } from "@behivetech/atoms.link";',
        ).length,
        1,
      );
    });

    it("skips a web-only import written in a comment", () => {
      assert.deepEqual(
        flagged(
          '// import { Link } from "@behivetech/atoms.link";\n/* export { Link } from "@behivetech/atoms.link"; */',
        ),
        [],
      );
    });
  });

  describe("the cross-package stylesheet rule", () => {
    const rules = (text: string) =>
      rulesOf({
        "panel.tsx": text,
        "package.json": JSON.stringify({ name: "@behivetech/atoms.panel" }),
      });

    it("ignores an import written in a comment", () => {
      assert.deepEqual(
        rules(
          '// import "@behivetech/atoms.card/styles.css";\n/*\n import "../card/card.css";\n*/\nexport const A = 1;',
        ),
        [],
      );
    });

    it("decides another package by the workspace, in any scope, not by a prefix", () => {
      [
        "@bht-component-registry/b/b.block.css",
        "@behivetech-ui/atoms.b/styles.css",
      ].forEach((specifier) => {
        const found = rules(`import "${specifier}";\nexport const A = 1;`);

        assert.equal(found.length, 1, specifier);
        assert.equal(found[0]?.rule, "cross-package-css");
      });
      assert.deepEqual(
        rules('import "@some-vendor/widget/widget.css";\nexport const A = 1;'),
        [],
      );
    });

    it("normalizes a relative path against the file's folder", () => {
      assert.equal(
        rules('import "./x/../../card/card.css";\nexport const A = 1;').length,
        1,
      );
      assert.deepEqual(
        rules('import "./x/../panel.css";\nexport const A = 1;'),
        [],
      );
    });

    it("ignores a bare third-party stylesheet", () => {
      assert.deepEqual(
        rules('import "katex/dist/katex.min.css";\nexport const A = 1;'),
        [],
      );
    });

    it("fails a relative path into another package's folder, and passes the package's own", () => {
      assert.equal(
        rules('import "../card/card.block.css";\nexport const A = 1;').length,
        1,
      );
      assert.deepEqual(rules('import "./panel.css";\nexport const A = 1;'), []);
    });

    it("reports the line of the import after a comment", () => {
      const found = checkBlockFolder(
        {
          "panel.tsx":
            '// note\nimport "@behivetech/atoms.card/styles.css";\nexport const A = 1;',
          "package.json": JSON.stringify({ name: "@behivetech/atoms.panel" }),
        },
        { workspacePackage: knownPackages },
      ).filter(({ rule }) => rule === "cross-package-css");

      assert.equal(found[0]?.line, 2);
    });

    it("ignores a noExternal entry in a comment, and one naming the package's own stylesheet", () => {
      assert.deepEqual(
        rulesOf({
          "tsup.config.ts": `export default createComponentConfig({\n  // noExternal: ["@behivetech/atoms.card/styles.css"]\n  noExternal: ["@behivetech/atoms.panel/panel.block.css"],\n});`,
          "package.json": JSON.stringify({ name: "@behivetech/atoms.panel" }),
        }),
        [],
      );
    });
  });

  it("fails an unreadable package.json instead of skipping the rules", () => {
    const found = rulesOf({
      "card.block.ts": BLOCK,
      "card.native.tsx": NATIVE,
      "package.json": "{ not json",
    });

    assert.equal(found.length, 1);
    assert.equal(found[0]?.rule, "unreadable-package-json");
  });

  // the setting of a package that re-emits Card's stylesheet so its own styles.css works alone
  const CARD_CSS = "@behivetech/atoms.card/card.block.css";
  const crossPackageCss = {
    "@behivetech/atoms.modal": { "modal.tsx": [CARD_CSS] },
    "@behivetech/atoms.drawer": { "drawer.tsx": [CARD_CSS] },
  };
  const withSetting = { workspacePackage: knownPackages, crossPackageCss };

  it("passes Modal and Drawer importing and bundling Card's block stylesheet when the setting lists them", () => {
    ["modal", "drawer"].forEach((name) => {
      const files = {
        [`${name}.tsx`]: `import "${CARD_CSS}";\nexport const A = 1;`,
        "tsup.config.ts": `export default createComponentConfig({ noExternal: ["${CARD_CSS}"] });`,
        "package.json": JSON.stringify({ name: `@behivetech/atoms.${name}` }),
      };

      assert.deepEqual(rulesOf(files, withSetting), [], name);
      // with no setting, which is the default, both are findings
      assert.deepEqual(
        rulesOf(files).map(({ rule, file }) => `${file} ${rule}`),
        [`${name}.tsx cross-package-css`, "tsup.config.ts cross-package-css"],
        name,
      );
    });
  });

  it("does not let Modal's entry cover another file of its package", () => {
    const found = rulesOf(
      {
        "other.tsx": `import "${CARD_CSS}";`,
        "package.json": JSON.stringify({ name: "@behivetech/atoms.modal" }),
      },
      withSetting,
    );

    assert.equal(found.length, 1);
  });
});

describe("checkBlockFolder: hand-written css beside a block", () => {
  const LEGACY = "apps/example/src/legacy";

  it("fails on a stray .css file", () => {
    const found = checkBlockFolder(
      folder({ "card.media.css": "@media (min-width: 33rem) {}" }),
    );

    assert.deepEqual(
      found.map(({ file, rule }) => ({ file, rule })),
      [{ file: "card.media.css", rule: "hand-written-css" }],
    );
    assert.match(found[0]?.message ?? "", /`handWrittenCss` setting/);
  });

  it("accepts the .block.css the build writes", () => {
    assert.deepEqual(
      checkBlockFolder(folder({ "card.block.css": ".BHT__Card {}" })),
      [],
    );
  });

  it("accepts the listed file in its own folder only", () => {
    const handWrittenCss = {
      [`${LEGACY}/Legacy.media.css`]: "moves into the block in #12",
    };

    assert.deepEqual(
      checkBlockFolder(folder({ "Legacy.media.css": "@media print {}" }), {
        folder: LEGACY,
        handWrittenCss,
      }),
      [],
    );
    assert.deepEqual(
      checkBlockFolder(folder({ "Legacy.media.css": "@media print {}" }), {
        folder: "apps/other",
        handWrittenCss,
      }).map(({ rule }) => rule),
      ["hand-written-css"],
    );
  });

  it("reads the key of a file in the workspace root's own folder with no slash in front", () => {
    const files = {
      "card.block.ts": BLOCK,
      "card.tsx": COMPONENT,
      "x.css": "",
    };

    assert.deepEqual(
      checkBlockFolder(files, {
        folder: "",
        handWrittenCss: { "x.css": "why" },
      }),
      [],
    );
    assert.deepEqual(
      checkBlockFolder(files, { folder: "" }).map(({ rule }) => rule),
      ["hand-written-css"],
    );
  });

  it("ignores .css in a folder with no block", () => {
    assert.deepEqual(
      checkBlockFolder({ "page.css": "body {}", "page.tsx": "export {}" }),
      [],
    );
  });
});

describe("checkBlockFolder: no block beside a route file", () => {
  const route = (inRouteFolder: boolean) =>
    checkBlockFolder(folder({}), { inRouteFolder }).map(
      ({ file, rule }) => `${file} ${rule}`,
    );

  it("fails a block in a route folder, naming the file and the rule", () => {
    assert.deepEqual(route(true), ["card.block.ts block-beside-route"]);
    assert.ok(
      checkBlockFolder(folder({}), {
        inRouteFolder: true,
      })[0]?.message.includes("card.block.ts"),
    );
  });

  it("fails a lone .block.css in a route folder", () => {
    assert.deepEqual(
      checkBlockFolder(
        { "page.tsx": "export default () => null;", "page.block.css": "" },
        { inRouteFolder: true },
      ).map(({ file, rule }) => `${file} ${rule}`),
      ["page.block.css block-beside-route"],
    );
  });

  it("accepts a block outside a route folder, and a folder with no block inside one", () => {
    assert.deepEqual(route(false), []);
    assert.deepEqual(
      checkBlockFolder(
        { "page.tsx": "export default () => null;" },
        { inRouteFolder: true },
      ),
      [],
    );
  });
});

describe("isRouteFolder", () => {
  const NEXT = { dependencies: { next: "^16.0.0" } };
  const EXPO_ROUTER = { dependencies: { "expo-router": "^6.0.0" } };

  it("takes app and pages at a package's root and under its src, whatever is below them", () => {
    for (const folder of [
      "app",
      "app/(tabs)",
      "pages",
      "pages/api",
      "src/app",
      "src/app/(group)/page",
      "src/pages/x",
    ]) {
      assert.equal(isRouteFolder(folder, NEXT), true, folder);
    }
    assert.equal(isRouteFolder("app/(tabs)", EXPO_ROUTER), true);
  });

  it("leaves out a look-alike, and a folder that only holds components", () => {
    for (const folder of [
      "",
      "src",
      "src/apple",
      "src/application",
      "src/components",
      "src/components/app",
      "src/pagesize",
      "appendix",
      "lib/app",
    ]) {
      assert.equal(isRouteFolder(folder, NEXT), false, folder);
    }
  });

  it("applies to a package that lists Next or Expo Router under dependencies only", () => {
    assert.equal(isRouteFolder("src/app", {}), false);
    assert.equal(
      isRouteFolder("src/app", { dependencies: { react: "19" } }),
      false,
    );
    // a library that has Next as a peer or a dev dependency has no routes of its own
    assert.equal(
      isRouteFolder("src/pages", { peerDependencies: { next: ">=15" } }),
      false,
    );
    assert.equal(
      isRouteFolder("src/pages", { devDependencies: { next: "^16" } }),
      false,
    );
  });
});

describe("isAppManifest", () => {
  it("is true for a package that depends on Next, Expo or Expo Router", () => {
    for (const name of ["next", "expo", "expo-router"]) {
      assert.equal(
        isAppManifest({ dependencies: { [name]: "1" } }),
        true,
        name,
      );
    }
    assert.equal(isAppManifest({ dependencies: { react: "19" } }), false);
    assert.equal(isAppManifest({}), false);
  });
});

describe("the module of a block a renderer imports (contract 940)", () => {
  const withImport = (file: string, line: string): Files =>
    folder({
      [file]: COMPONENT.replace(
        'import { card } from "./card.block.web";',
        line,
      ),
    });
  const DEFINITION_IMPORTS = [
    `import { card } from "./card.block";`,
    `import { card } from "./card.block.js";`,
    `import { card } from "./card.block.ts";`,
    `import card from "./card.block";`,
    `import * as blocks from "./card.block"; const card = blocks.card;`,
    `export { card } from "./card.block";`,
    `export * from "./card.block";`,
    `const { card } = require("./card.block");`,
    `const card = (await import("./card.block")).card;`,
    `import card = require("./card.block");`,
    `import { card } from "@/components/card/card.block";`,
    `import { card } from "../other/other.block";`,
  ];

  it("fails a renderer that imports the definition, in every form of import, and names the module to import", () => {
    for (const line of DEFINITION_IMPORTS) {
      const found = checkBlockFolder(withImport("card.tsx", line)).filter(
        (problem) => problem.rule === "definition-in-renderer",
      );

      assert.equal(found.length, 1, line);
      assert.equal(found[0]?.file, "card.tsx", line);
      assert.match(found[0]?.message ?? "", /\.block\.web"/, line);
    }
  });

  it("tells a native renderer to import the native module", () => {
    const found = checkBlockFolder(
      withImport("card.native.tsx", `import { card } from "./card.block";`),
    ).filter((problem) => problem.rule === "definition-in-renderer");

    assert.equal(found.length, 1);
    assert.match(found[0]?.message ?? "", /\.block\.native"/);
  });

  it("allows the definition as a type, in a block file, in a generated module and in a test", () => {
    assert.deepEqual(
      rules(
        folder({
          "card.tsx": COMPONENT.replace(
            'import { card } from "./card.block.web";',
            `import { card } from "./card.block.web";\nimport type { card as source } from "./card.block";\nimport { type Props, type Other } from "./card.block";`,
          ),
          "card.spec.tsx": `import { card } from "./card.block";\ntest("x", () => card);`,
          "card.test.ts": `import { card } from "./card.block";`,
          "card.block.web.ts": `import type { card } from "./card.block";\nexport const x = 1;`,
          "card.block.native.ts": `import type { card } from "./card.block";\nexport const x = 1;`,
        }),
      ),
      [],
    );
  });

  it("does not read a comment or a string as an import", () => {
    assert.deepEqual(
      rules(
        folder({
          "note.ts": `// import { card } from "./card.block";\nexport const text = 'from "./card.block"';`,
        }),
      ),
      [],
    );
  });

  it("fails a web file that imports the native module, and a native file that imports the web module", () => {
    assert.deepEqual(
      rules(
        withImport("card.tsx", `import { card } from "./card.block.native";`),
      ),
      ["wrong-platform-module"],
    );
    assert.deepEqual(
      rules(
        withImport(
          "card.native.tsx",
          `import { card } from "./card.block.web";`,
        ),
      ),
      ["wrong-platform-module"],
    );
    assert.deepEqual(
      rules(
        withImport(
          "card.native.tsx",
          `import { card } from "./card.block.native";`,
        ),
      ),
      [],
    );
  });

  it("takes a `.tsx` that imports the native runtime for a native file, and a spec under __tests__ for a test", () => {
    const native = (module: string) =>
      withImport(
        "card.tsx",
        `import { useBlock } from "@behivetech/blocks.core/native";\nimport { card } from "${module}";`,
      );

    assert.deepEqual(rules(native("./card.block.native")), []);
    assert.deepEqual(rules(native("./card.block.web")), [
      "wrong-platform-module",
    ]);
    assert.deepEqual(rules(native("./card.block")), ["definition-in-renderer"]);
    assert.deepEqual(
      rules(
        withImport(
          "__tests__/card-values.ts",
          `import { card } from "../card.block";`,
        ),
      ),
      [],
    );
  });

  it("holds an example file to the rule, which ships to the browser, but not a spec or a test", () => {
    for (const name of ["card.example.tsx", "card.example.ts"]) {
      assert.deepEqual(
        rules(withImport(name, `import { card } from "./card.block";`)),
        ["definition-in-renderer"],
        name,
      );
    }
    for (const name of [
      "card.spec.tsx",
      "card.test.ts",
      "card.test-d.ts",
      "card.spec.mts",
      "__tests__/values.ts",
    ]) {
      assert.deepEqual(
        rules(withImport(name, `import { card } from "./card.block";`)),
        [],
        name,
      );
    }
  });

  it("takes every renderer of a native-only package for native, and never suggests the web module there", () => {
    const check = (line: string) =>
      checkBlockFolder(withImport("card.tsx", line), { nativeOnly: true });

    assert.deepEqual(check(`import { card } from "./card.block.native";`), []);
    assert.deepEqual(
      check(`import { card } from "./card.block.web";`).map((p) => p.rule),
      ["wrong-platform-module"],
    );
    const [definition] = check(`import { card } from "./card.block";`);

    assert.equal(definition?.rule, "definition-in-renderer");
    assert.match(definition?.message ?? "", /"\.\/card\.block\.native"/);
    assert.doesNotMatch(definition?.message ?? "", /\.web/);
  });

  it("calls a package native-only when it depends on React Native or Expo and on neither React DOM nor Next", () => {
    const manifest = (...names: string[]) => ({
      dependencies: Object.fromEntries(names.map((name) => [name, "1"])),
    });

    assert.equal(isNativeOnlyManifest(manifest("expo", "react")), true);
    assert.equal(isNativeOnlyManifest(manifest("react-native")), true);
    assert.equal(isNativeOnlyManifest(manifest("expo", "react-dom")), false);
    assert.equal(isNativeOnlyManifest(manifest("react-native", "next")), false);
    assert.equal(isNativeOnlyManifest(manifest("react")), false);
    assert.equal(
      isNativeOnlyManifest({ peerDependencies: { "react-native": "1" } }),
      false,
    );
    assert.equal(
      isNativeOnlyManifest({
        dependencies: { "react-native": "1" },
        peerDependencies: { "react-dom": "1" },
      }),
      false,
    );
    assert.equal(
      isNativeOnlyManifest({
        dependencies: { expo: "1" },
        peerDependencies: { next: "1" },
      }),
      false,
    );
  });

  it("still holds a renderer that imports the generated module to every other rule", () => {
    assert.deepEqual(
      rules(
        folder({
          "card.tsx": COMPONENT.replace(
            `<div {...rootProps}>`,
            `<div className="x" {...rootProps}>`,
          ),
        }),
      ),
      ["class-outside-spread"],
    );
    assert.deepEqual(
      rules(
        folder({
          "card.tsx": COMPONENT.replace(
            `childProps("body")`,
            `childProps("title")`,
          ),
        }),
      ),
      ["unused-child"],
    );
  });
});
