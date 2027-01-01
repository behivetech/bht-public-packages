import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { BuildError } from "./build-error.js";
import { renderBlockOutputs, nativePathFor } from "./build-file.js";
import { reportBlock } from "./report.js";
import { renderBlocks } from "./render-css.js";
import { compileBlock } from "./rules.js";

/*
 * The named keys of a media entry and of an `@media` or `@container` block of `web`, the `open` state and the
 * children of a child's own state (contract 984, sections 3.2 and 5, #1051): each builds to the selector the key it
 * replaces would have, inside the same condition.
 */

const compile = (definition: Record<string, unknown>, name = "BHT__Demo") =>
  compileBlock(name, definition, "demo.block.ts");

/** Each rule as `selector { declarations }`, in `@media` or `@container` wrappers, in the order written. */
const css = (definition: Record<string, unknown>): string[] =>
  compile(definition).rules.map(
    (rule) =>
      `${rule.media ? `@media ${rule.media} ` : ""}${rule.container ? `@container ${rule.container} ` : ""}${rule.selector} { ${rule.declarations.join("; ")} }`,
  );

const render = (definition: Record<string, unknown>): string =>
  renderBlocks([compile(definition)]);

const message = (definition: Record<string, unknown>): string => {
  let text = "";

  try {
    compile(definition);
  } catch (error) {
    expect(error).toBeInstanceOf(BuildError);
    text = (error as Error).message;
  }

  return text;
};

describe("a media entry's named keys", () => {
  it("writes pseudo under the media query of the entry", () => {
    expect(
      css({
        media: {
          print: { pseudo: { before: { web: { display: "none" } } } },
        },
      }),
    ).toEqual(["@media print .BHT__Demo::before { display: none }"]);
  });

  it("writes the entry's own declarations first, then nth, states, pseudo and the pseudo-elements of its states", () => {
    expect(
      css({
        media: {
          md: {
            opacity: 1,
            pseudo: { after: { opacity: 0.1 } },
            states: {
              hover: { opacity: 0.8, pseudo: { after: { opacity: 0.2 } } },
            },
            nth: { first: { opacity: 0.9 } },
          },
        },
      }),
    ).toEqual([
      "@media (min-width: 48rem) .BHT__Demo { opacity: 1 }",
      "@media (min-width: 48rem) .BHT__Demo:first-child { opacity: 0.9 }",
      "@media (min-width: 48rem) .BHT__Demo:hover { opacity: 0.8 }",
      "@media (min-width: 48rem) .BHT__Demo::after { opacity: 0.1 }",
      "@media (min-width: 48rem) .BHT__Demo:hover::after { opacity: 0.2 }",
    ]);
  });

  it("reaches a child, a variant and a variant's child, each on its own selector", () => {
    const rules = css({
      children: {
        a: { media: { reducedMotion: { pseudo: { after: { opacity: 0 } } } } },
      },
      variants: {
        v: {
          media: { print: { pseudo: { before: { opacity: 0 } } } },
          children: {
            a: { media: { print: { pseudo: { after: { opacity: 1 } } } } },
          },
        },
      },
    });

    expect(rules).toEqual([
      "@media (prefers-reduced-motion: reduce) .BHT__Demo__a::after { opacity: 0 }",
      "@media print .BHT__Demo--v.BHT__Demo::before { opacity: 0 }",
      "@media print .BHT__Demo--v .BHT__Demo__a::after { opacity: 1 }",
    ]);
  });

  it("keeps the states' unless, nested states and the root's variants in an unless", () => {
    expect(
      css({
        variants: { open: {} },
        media: {
          md: {
            states: {
              hover: {
                opacity: 1,
                unless: { states: ["disabled"], variants: ["open"] },
                states: { pressed: { opacity: 0.5 } },
              },
            },
          },
        },
      }),
    ).toEqual([
      "@media (min-width: 48rem) .BHT__Demo:hover:not(:disabled, .BHT__Demo--open) { opacity: 1 }",
      "@media (min-width: 48rem) .BHT__Demo:hover:not(:disabled, .BHT__Demo--open):active { opacity: 0.5 }",
    ]);
  });

  it("refuses variants in an unless on a child, as in any state of a child", () => {
    expect(
      message({
        variants: { open: {} },
        children: {
          a: {
            media: {
              md: {
                states: {
                  hover: { opacity: 1, unless: { variants: ["open"] } },
                },
              },
            },
          },
        },
      }),
    ).toContain("only valid on the root and on a variant");
  });

  it("refuses a name that is not a pseudo-element, a state or a position, and a child in a state of an entry", () => {
    expect(message({ media: { md: { pseudo: { nope: {} } } } })).toContain(
      "BHT__Demo.media.md.pseudo.nope: is not one of before, after",
    );
    expect(message({ media: { md: { states: { nope: {} } } } })).toContain(
      "BHT__Demo.media.md.states.nope: is not one of hover",
    );
    expect(message({ media: { md: { nth: { third: {} } } } })).toContain(
      "BHT__Demo.media.md.nth.third",
    );
    expect(
      message({
        children: { a: {} },
        media: { md: { states: { hover: { children: { a: {} } } } } },
      }),
    ).toContain('an entry cannot have "children"');
  });

  it("writes a pseudo-element's `content` only through its web, as everywhere", () => {
    expect(
      message({
        media: { md: { pseudo: { after: { web: { "&:hover": {} } } } } },
      }),
    ).toContain("declarations only");
  });
});

describe("the named keys of an @media and an @container block of web", () => {
  it("writes them inside the condition, after the block's own declarations and & blocks", () => {
    expect(
      css({
        web: {
          "@media (hover: hover)": {
            display: "grid",
            pseudo: { after: { opacity: 0 } },
            states: { hover: { opacity: 1 } },
            nth: { odd: { opacity: 0.5 } },
          },
        },
      }),
    ).toEqual([
      "@media (hover: hover) .BHT__Demo { display: grid }",
      "@media (hover: hover) .BHT__Demo:nth-child(odd) { opacity: 0.5 }",
      "@media (hover: hover) .BHT__Demo:hover { opacity: 1 }",
      "@media (hover: hover) .BHT__Demo::after { opacity: 0 }",
    ]);
  });

  it("writes them inside a container query, by its name or a breakpoint", () => {
    expect(
      css({
        children: {
          a: {
            web: {
              "@container site-header (min-width: 64rem)": {
                pseudo: { before: { web: { content: '""' } } },
              },
              "@container site-header lg": {
                states: { focusVisible: { opacity: 1 } },
              },
            },
          },
        },
      }),
    ).toEqual([
      '@container site-header (min-width: 64rem) .BHT__Demo__a::before { content: "" }',
      expect.stringMatching(
        /^@container site-header \(min-width: .*\) \.BHT__Demo__a:focus-visible \{ opacity: 1 \}$/,
      ),
    ]);
  });

  it("is not a declaration: a pseudo key of a media entry's web is refused", () => {
    expect(
      message({
        media: { md: { web: { pseudo: { after: { opacity: 0 } } } } },
      }),
    ).not.toBe("");
  });

  it("refuses a bad entry, and keeps refusing an at-rule inside the block", () => {
    expect(
      message({
        web: { "@media (hover: hover)": { pseudo: { nope: {} } } },
      }),
    ).toContain("is not one of before, after");
    expect(
      message({
        web: { "@media (hover: hover)": { "@media (a)": { gap: 0 } } },
      }),
    ).toContain("is an at-rule");
  });

  it("renders to the same CSS as the selector key it replaces", () => {
    const named = render({
      web: {
        "@media (hover: hover)": { pseudo: { after: { opacity: 0 } } },
      },
    });
    const keyed = render({
      web: { "@media (hover: hover)": { "&::after": { opacity: 0 } } },
    });

    expect(named).toBe(keyed);
  });
});

describe("states.open", () => {
  it("writes [open] on the node, with its own pseudo, children and unless, after delayedOpen", () => {
    expect(
      css({
        states: {
          open: { opacity: 1, pseudo: { after: { opacity: 0 } } },
          delayedOpen: { opacity: 0.5 },
          hover: { unless: { states: ["open"] }, opacity: 0.2 },
        },
      }),
    ).toEqual([
      ".BHT__Demo:hover:not([open]) { opacity: 0.2 }",
      ".BHT__Demo[data-state=delayed-open] { opacity: 0.5 }",
      ".BHT__Demo[open] { opacity: 1 }",
      ".BHT__Demo[open]::after { opacity: 0 }",
    ]);
  });

  it("restyles the declared children of a child that is open", () => {
    expect(
      css({
        children: {
          more: {
            marginTop: "1rem",
            states: {
              open: {
                children: {
                  moreOpen: { display: "none" },
                  moreClose: { web: { display: "inline" } },
                },
              },
            },
          },
          moreOpen: {},
          moreClose: {},
        },
      }),
    ).toEqual([
      ".BHT__Demo__more { margin-top: 1rem }",
      ".BHT__Demo__more[open] .BHT__Demo__more-open { display: none }",
      ".BHT__Demo__more[open] .BHT__Demo__more-close { display: inline }",
    ]);
  });

  it("refuses a child of a state that the block does not declare, in a child's state too", () => {
    expect(
      message({
        children: { more: { states: { open: { children: { nope: {} } } } } },
      }),
    ).toContain("is not declared in the top-level children");
  });

  it("builds to the CSS of the selector keys it replaces", () => {
    const named = render({
      children: {
        more: {
          marginTop: "1rem",
          states: { open: { children: { label: { display: "none" } } } },
        },
        label: {},
      },
    });
    const keyed = render({
      children: {
        more: {
          marginTop: "1rem",
          web: { "&[open] .BHT__Demo__label": { display: "none" } },
        },
        label: {},
      },
    });

    expect(named).toBe(keyed);
  });
});

describe("nth entries that nest children", () => {
  const table = {
    children: {
      bodyRow: {
        nth: { last: { children: { cell: { borderBottomWidth: 0 } } } },
        states: {
          hover: {
            children: {
              cell: { pseudo: { after: { opacity: 1 } } },
            },
          },
        },
      },
      cell: { padding: "1rem" },
    },
  };

  it("writes the children an entry restyles after the entry's own rule, on the position's selector", () => {
    expect(
      css({
        children: {
          row: {
            opacity: 1,
            nth: {
              odd: {
                opacity: 0.5,
                children: { cell: { opacity: 0.1, web: { color: "red" } } },
              },
              "3n+2": { children: { cell: { opacity: 0.2 } } },
            },
          },
          cell: {},
        },
      }),
    ).toEqual([
      ".BHT__Demo__row { opacity: 1 }",
      ".BHT__Demo__row:nth-child(odd) { opacity: 0.5 }",
      ".BHT__Demo__row:nth-child(odd) .BHT__Demo__cell { opacity: 0.1; color: red }",
      ".BHT__Demo__row:nth-child(3n + 2) .BHT__Demo__cell { opacity: 0.2 }",
    ]);
  });

  it("builds the last row's cells and a hovered row's cell pseudo-element, as the selector keys they replace", () => {
    expect(css(table)).toEqual([
      ".BHT__Demo__body-row:last-child .BHT__Demo__cell { border-bottom-width: 0 }",
      ".BHT__Demo__body-row:hover .BHT__Demo__cell::after { opacity: 1 }",
      ".BHT__Demo__cell { padding: 1rem }",
    ]);
    expect(render(table)).toBe(
      render({
        children: {
          bodyRow: {
            web: {
              "&:last-child .BHT__Demo__cell": { borderBottomWidth: 0 },
              "&:hover .BHT__Demo__cell::after": { opacity: 1 },
            },
          },
          cell: { padding: "1rem" },
        },
      }),
    );
  });

  it("nests the children of a variant, a variant's child and the root", () => {
    expect(
      css({
        children: { row: {}, cell: {} },
        nth: { first: { children: { cell: { opacity: 0 } } } },
        variants: {
          v: {
            nth: { first: { children: { cell: { opacity: 1 } } } },
            children: {
              row: { nth: { last: { children: { cell: { opacity: 2 } } } } },
            },
          },
        },
      }),
    ).toEqual([
      ".BHT__Demo:first-child .BHT__Demo__cell { opacity: 0 }",
      ".BHT__Demo--v.BHT__Demo:first-child .BHT__Demo__cell { opacity: 1 }",
      ".BHT__Demo--v .BHT__Demo__row:last-child .BHT__Demo__cell { opacity: 2 }",
    ]);
  });

  it("refuses a child the block does not declare, a name that is not a position, and children in a media entry's nth", () => {
    expect(
      message({
        children: { row: { nth: { last: { children: { nope: {} } } } } },
      }),
    ).toContain("is not declared in the top-level children");
    expect(
      message({
        children: {
          row: { nth: { last: { children: { cell: { children: {} } } } } },
          cell: {},
        },
      }),
    ).toContain("cannot have");
    expect(
      message({
        children: {
          cell: {},
          row: { nth: { third: { children: { cell: {} } } } },
        },
      }),
    ).toContain("BHT__Demo.children.row.nth.third");
    expect(
      message({
        children: { cell: {} },
        media: { md: { nth: { first: { children: { cell: {} } } } } },
      }),
    ).toContain('an entry cannot have "children"');
  });
});

describe("the named keys of a child's and a variant's own media", () => {
  it("writes pseudo and states of a child and of a variant inside the entry's query, and of a forced-colors @media block of web", () => {
    expect(
      css({
        children: {
          item: {
            media: {
              maxSm: {
                pseudo: { before: { opacity: 0 } },
                states: { focusVisible: { opacity: 1 } },
              },
            },
          },
        },
        variants: {
          dense: {
            media: { md: { pseudo: { after: { opacity: 0.5 } } } },
            web: {
              "@media (forced-colors: active)": {
                states: { focusVisible: { opacity: 0.2 } },
                pseudo: { after: { opacity: 0.4 } },
              },
            },
            children: {
              item: {
                web: {
                  "@media (forced-colors: active)": {
                    states: { focusVisible: { opacity: 0.3 } },
                  },
                },
              },
            },
          },
        },
      }),
    ).toEqual([
      "@media (max-width: 40rem) .BHT__Demo__item:focus-visible { opacity: 1 }",
      "@media (max-width: 40rem) .BHT__Demo__item::before { opacity: 0 }",
      "@media (min-width: 48rem) .BHT__Demo--dense.BHT__Demo::after { opacity: 0.5 }",
      "@media (forced-colors: active) .BHT__Demo--dense.BHT__Demo:focus-visible { opacity: 0.2 }",
      "@media (forced-colors: active) .BHT__Demo--dense.BHT__Demo::after { opacity: 0.4 }",
      "@media (forced-colors: active) .BHT__Demo--dense .BHT__Demo__item:focus-visible { opacity: 0.3 }",
    ]);
  });
});

describe("what native makes of them", () => {
  const scratch = mkdtempSync(join(tmpdir(), "block-media-named-"));

  writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');
  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  const definition = {
    opacity: 1,
    states: { open: { opacity: 0.5 } },
    media: {
      print: { pseudo: { before: { web: { display: "none" } } } },
      md: {
        opacity: 0.9,
        pseudo: { after: { opacity: 0 } },
        states: { hover: { opacity: 0.1 } },
        nth: { first: { opacity: 0.3 } },
      },
    },
    children: {
      more: { states: { open: { children: { label: { display: "none" } } } } },
      label: {},
      row: {
        nth: {
          last: {
            opacity: 0.6,
            children: {
              cell: { opacity: 0.7, pseudo: { after: { opacity: 0.8 } } },
            },
          },
        },
      },
      cell: {},
    },
  };

  it("lists each of them in the build report as skipped on native", () => {
    const lines = reportBlock("BHT__Demo", definition, "demo.block.ts");

    expect(lines).toEqual(
      expect.arrayContaining([
        expect.stringContaining(
          "BHT__Demo.media.print.pseudo: a named key under print",
        ),
        expect.stringContaining(
          "BHT__Demo.media.md.pseudo: a named key under md",
        ),
        expect.stringContaining(
          "BHT__Demo.media.md.states: a named key under md",
        ),
        expect.stringContaining("BHT__Demo.media.md.nth: a named key under md"),
        expect.stringContaining(
          "BHT__Demo.states.open: writes the selector .BHT__Demo[open] (skipped on native: it has no such state)",
        ),
        expect.stringContaining(
          "BHT__Demo.children.more.states.open.children.label: a child of a child's own state is written to the CSS (skipped on native",
        ),
        expect.stringContaining(
          "BHT__Demo.children.row.nth.last.children.cell: a child of an nth entry is written to the CSS (skipped on native",
        ),
        expect.stringContaining(
          "BHT__Demo.children.row.nth.last.children.cell.pseudo.after: a pseudo-element of a nested child is written to the CSS (skipped on native)",
        ),
      ]),
    );
  });

  it("builds the native module, which takes the entry's style and nothing it names", async () => {
    const file = join(scratch, "demo.block.ts");

    writeFileSync(
      file,
      `export const demo = { name: "BHT__Demo", definition: ${JSON.stringify(definition)} };\n`,
    );
    const outputs = await renderBlockOutputs(file);
    const native = outputs[nativePathFor(file)] as string;

    expect(native).toContain("0.9");
    expect(native).not.toContain("0.1");
    expect(native).not.toContain("0.3");
    // the row's own `nth` entry is native's, the cell it restyles is not
    expect(native).toContain("0.6");
    expect(native).not.toContain("0.7");
    expect(native).not.toContain("0.8");
    expect(native).not.toContain("[open]");
  });
});
