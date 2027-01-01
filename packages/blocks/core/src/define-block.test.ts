import { describe, expect, it } from "vitest";
import { BlockError } from "./block-error.js";
import { defineBlock } from "./define-block.js";
import { isValidKey, toKebab } from "./names.js";
import { containerPrelude } from "./reserved-keys.js";
import { UNIVERSAL_STYLE_KEYS } from "./style-keys.js";

/** Calls `defineBlock` as plain JavaScript would, past the types, to reach the run-time checks. */
const loose = defineBlock as unknown as (
  name: string,
  definition: unknown,
) => unknown;

describe("defineBlock", () => {
  it("returns the name and the definition unchanged", () => {
    const definition = {
      display: "flex",
      children: { label: { fontWeight: "600" } },
      variants: { primary: { opacity: 1 } },
    } as const;
    const block = defineBlock("BHT__Button", definition);

    expect(block.name).toBe("BHT__Button");
    expect(block.definition).toBe(definition);
  });

  describe("freezes what it returns, so a later write cannot change what the build read (#1033)", () => {
    const made = () =>
      defineBlock("BHT__Frozen", {
        display: "flex",
        web: { cursor: "pointer" },
        states: { hover: { opacity: 0.9, pseudo: { after: { opacity: 1 } } } },
        children: { label: { fontWeight: "600" } },
        variants: { on: { opacity: 1 } },
      });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- reaches into the frozen shapes past the types
    const loosely = (block: unknown) => block as Record<string, any>;

    it("refuses a new key, an assignment and an Object.assign on the block and its definition", () => {
      const block = made();

      expect(() => {
        loosely(block).name = "Other";
      }).toThrow(TypeError);
      expect(() => {
        loosely(block.definition).web = { color: "red" };
      }).toThrow(TypeError);
      expect(() => Object.assign(block.definition, { opacity: 0.5 })).toThrow(
        TypeError,
      );
    });

    it("refuses a write at depth, in a child, a state, a pseudo-element and a variant", () => {
      const block = loosely(made());

      expect(() => {
        block.definition.children.label.fontWeight = "700";
      }).toThrow(TypeError);
      expect(() => {
        block.definition.states.hover.pseudo.after.opacity = 0;
      }).toThrow(TypeError);
      expect(() => {
        block.definition.variants.on.opacity = 0;
      }).toThrow(TypeError);
      expect(() => {
        block.definition.web.cursor = "default";
      }).toThrow(TypeError);
    });

    it("still reads the same definition it was given", () => {
      const definition = { opacity: 1, children: { a: { opacity: 0 } } };

      expect(defineBlock("BHT__Same", definition).definition).toBe(definition);
      expect(Object.isFrozen(definition.children.a)).toBe(true);
    });
  });

  it("refuses unless.variants on a child, where the modifier class is not on the element (#1033)", () => {
    expect(() =>
      loose("X", {
        variants: { busy: {} },
        children: {
          a: { states: { hover: { unless: { variants: ["busy"] } } } },
        },
      }),
    ).toThrow("variants are only valid on the root and on a variant");
    expect(() =>
      loose("X", {
        variants: { busy: {}, wide: {} },
        states: { hover: { unless: { variants: ["busy"] } } },
      }),
    ).not.toThrow();
  });

  it("accepts an empty definition", () => {
    expect(defineBlock("Empty", {}).name).toBe("Empty");
  });

  it("accepts a variant that nests a declared child", () => {
    expect(() =>
      defineBlock("Ok", {
        children: { label: {} },
        variants: { big: { children: { label: { opacity: 0 } } } },
      }),
    ).not.toThrow();
  });

  it.each(["", "two words", " lead"])("refuses the name %j", (name) => {
    expect(() => loose(name, {})).toThrow(BlockError);
  });

  it("refuses a non-object definition", () => {
    expect(() => loose("X", "nope")).toThrow(/X must be an object/);
    expect(() => loose("X", null)).toThrow(BlockError);
  });

  it("refuses an unknown style property, naming where it is", () => {
    expect(() => loose("X", { colr: "#fff" })).toThrow(
      'X: "colr" is not a style property',
    );
    expect(() => loose("X", { children: { label: { colr: 1 } } })).toThrow(
      'X.children.label: "colr" is not a style property',
    );
    expect(() => loose("X", { variants: { big: { colr: 1 } } })).toThrow(
      'X.variants.big: "colr" is not a style property',
    );
  });

  it("refuses a web-only property at the top level", () => {
    expect(() => loose("X", { cursor: "pointer" })).toThrow(
      '"cursor" is web-only: write it in web',
    );
  });

  it("accepts a11y on the root, a child and a variant, and on a child a variant nests", () => {
    expect(
      defineBlock("X", {
        a11y: { role: "button", disabled: false },
        children: { icon: { a11y: { hidden: true } } },
        variants: {
          disabled: {
            a11y: { disabled: true },
            children: { icon: { a11y: { role: "img", hidden: false } } },
          },
        },
      }).name,
    ).toBe("X");
  });

  it.each([
    [
      "a label, which is text and goes to useBlock",
      { a11y: { label: "Save" } },
      'X.a11y: "label" is a runtime value',
    ],
    [
      "`named`, which a renderer says where it renders",
      { a11y: { role: "tabpanel", named: true } },
      'X.a11y: "named" is the renderer\'s word that its element is named where it is rendered: pass it to useBlock or childProps',
    ],
    [
      "a role in a variant, which holds state keys only",
      { variants: { v: { a11y: { role: "button" } } } },
      'X.variants.v.a11y: "role" is not allowed in a variant',
    ],
    [
      "a key that is not an accessibility key",
      { a11y: { colour: true } },
      'X.a11y: "colour" is not allowed',
    ],
    [
      "a role that is not an ARIA role",
      { a11y: { role: "buton" } },
      'X.a11y: "buton" is not a value of "role"',
    ],
    [
      "a state that is not a boolean",
      { children: { a: { a11y: { disabled: "yes" } } } },
      'X.children.a.a11y: "yes" is not a value of "disabled"',
    ],
    [
      "an a11y that is not an object",
      { a11y: "button" },
      "X.a11y: must be an object",
    ],
  ])("refuses %s", (_what, definition, message) => {
    expect(() => loose("X", definition)).toThrow(message);
  });

  it("refuses children and variants where the contract has none", () => {
    expect(() => loose("X", { children: { a: { variants: {} } } })).toThrow(
      'a child cannot have "variants"',
    );
    expect(() => loose("X", { children: { a: { children: {} } } })).toThrow(
      'a child cannot have "children"',
    );
    expect(() => loose("X", { variants: { a: { variants: {} } } })).toThrow(
      'a variant cannot have "variants"',
    );
  });

  it("refuses a variant that nests a child the top level does not declare", () => {
    expect(() =>
      loose("X", {
        children: { label: {} },
        variants: { big: { children: { icon: {} } } },
      }),
    ).toThrow(
      'X.variants.big.children: "icon" is not declared in the top-level children',
    );
  });

  it.each(["Label", "_label", "1st", "iconURL", "icon-only", "icon only", ""])(
    "refuses the child and variant name %j",
    (name) => {
      expect(() => loose("X", { children: { [name]: {} } })).toThrow(
        BlockError,
      );
      expect(() => loose("X", { variants: { [name]: {} } })).toThrow(
        BlockError,
      );
    },
  );

  it("refuses a children or variants map that is not an object", () => {
    expect(() => loose("X", { children: [] })).toThrow(BlockError);
    expect(() => loose("X", { variants: "big" })).toThrow(BlockError);
    expect(() => loose("X", { children: { label: 5 } })).toThrow(BlockError);
  });
});

describe("the named keys: pseudo, unless, nth formulas and inside (#1033)", () => {
  const sheet = { name: "BHT__Sheet", definition: { variants: { print: {} } } };

  it("accepts each of them", () => {
    expect(() =>
      loose("X", {
        pseudo: {
          before: {},
          after: { web: { content: '""' } },
          selection: {},
        },
        nth: { "3n+2": { opacity: 1 }, lastOfMany: {} },
        variants: { open: {} },
        states: {
          hover: {
            unless: { states: ["disabled"], variants: ["open"] },
            pseudo: { after: { opacity: 1 } },
          },
        },
        inside: [{ block: sheet, variant: "print", opacity: 1 }],
      }),
    ).not.toThrow();
  });

  it.each([
    ["a block that is not a block", { block: "BHT__Sheet", variant: "print" }],
    ["a variant the other block lacks", { block: sheet, variant: "dark" }],
    [
      "a variant that is not a valid key",
      {
        block: { name: "O", definition: { variants: { "a-b": {} } } },
        variant: "a-b",
      },
    ],
    [
      "a block name that is not an identifier",
      {
        block: { name: "O{}", definition: { variants: { a: {} } } },
        variant: "a",
      },
    ],
    ["a nested key", { block: sheet, variant: "print", states: { hover: {} } }],
    [
      "a selector in its web",
      { block: sheet, variant: "print", web: { "&:hover": { opacity: 1 } } },
    ],
  ])("refuses an inside entry with %s", (_what, entry) => {
    expect(() => loose("X", { inside: [entry] })).toThrow(BlockError);
  });

  it("refuses inside that is not a list", () => {
    expect(() => loose("X", { inside: sheet })).toThrow(BlockError);
  });

  it.each(["0n", "n", "3n+0", "3n + 2", "-2n+1", "even2", "3"])(
    "refuses the nth name %j",
    (name) => {
      expect(() => loose("X", { nth: { [name]: {} } })).toThrow(BlockError);
    },
  );

  it.each(["cursor", "marker", "AFTER"])(
    "refuses the pseudo name %j",
    (name) => {
      expect(() => loose("X", { pseudo: { [name]: {} } })).toThrow(BlockError);
    },
  );

  it.each([
    ["a state that is not one", { states: ["fast"] }],
    ["a variant the block lacks", { variants: ["gone"] }],
    ["a bare list", ["disabled"]],
    ["a string", "disabled"],
  ])("refuses a malformed unless: %s", (_what, unless) => {
    expect(() =>
      loose("X", { states: { hover: { unless, opacity: 1 } } }),
    ).toThrow(BlockError);
  });
});

describe("the named keys of a media entry and an at-rule block, the open state and a child's nested children (#1051)", () => {
  it("accepts pseudo, states and nth in a media entry, and an open state with its children on a child", () => {
    expect(() =>
      loose("X", {
        children: {
          more: {
            states: {
              open: {
                children: { label: { display: "none" } },
                pseudo: { after: { opacity: 0 } },
              },
            },
            media: { print: { pseudo: { after: { opacity: 0 } } } },
          },
          label: {},
        },
        media: {
          print: { pseudo: { before: { web: { display: "none" } } } },
          reducedMotion: { pseudo: { after: { web: { transition: "none" } } } },
          md: {
            nth: { first: { opacity: 1 } },
            states: {
              hover: { opacity: 1, states: { pressed: { opacity: 0 } } },
            },
          },
        },
        variants: {
          v: {
            children: {
              more: { states: { open: { children: { label: {} } } } },
            },
          },
        },
        states: { open: { opacity: 1 } },
      }),
    ).not.toThrow();
  });

  it("refuses a child of a state that the block does not declare, on a child and on a variant's child", () => {
    expect(() =>
      loose("X", {
        children: { more: { states: { open: { children: { nope: {} } } } } },
      }),
    ).toThrow(
      'X.children.more.states.open.children: "nope" is not declared in the top-level children',
    );
    expect(() =>
      loose("X", {
        children: { more: {} },
        variants: {
          v: {
            children: {
              more: { states: { open: { children: { nope: {} } } } },
            },
          },
        },
      }),
    ).toThrow(
      'X.variants.v.children.more.states.open.children: "nope" is not declared in the top-level children',
    );
  });

  it("accepts the declared children in an nth entry of the root, a variant and a child, and refuses the rest (#1051)", () => {
    expect(() =>
      loose("X", {
        children: {
          row: { nth: { last: { children: { cell: { opacity: 0 } } } } },
          cell: {},
        },
        nth: { first: { children: { cell: { pseudo: { after: {} } } } } },
        variants: {
          v: {
            nth: { odd: { children: { cell: {} } } },
            children: {
              row: { nth: { "3n+2": { children: { cell: {} } } } },
            },
          },
        },
      }),
    ).not.toThrow();
    expect(() =>
      loose("X", {
        children: { row: { nth: { last: { children: { nope: {} } } } } },
      }),
    ).toThrow(
      'X.children.row.nth.last.children: "nope" is not declared in the top-level children',
    );
    expect(() =>
      loose("X", {
        children: { cell: {} },
        variants: { v: { nth: { odd: { children: { nope: {} } } } } },
      }),
    ).toThrow(
      'X.variants.v.nth.odd.children: "nope" is not declared in the top-level children',
    );
    expect(() =>
      loose("X", {
        children: {
          cell: {},
          row: { nth: { last: { children: { cell: { nth: {} } } } } },
        },
      }),
    ).toThrow('an entry cannot have "nth"');
    expect(() =>
      loose("X", {
        children: { cell: {} },
        nth: { first: { variants: {} } },
      }),
    ).toThrow(
      'an entry cannot have "variants" (it holds style properties and children)',
    );
    expect(() =>
      loose("X", {
        children: { cell: {} },
        media: { md: { nth: { first: { children: { cell: {} } } } } },
      }),
    ).toThrow('an entry cannot have "children"');
  });

  it("checks what a media entry's named keys hold", () => {
    expect(() =>
      loose("X", { media: { md: { pseudo: { nope: {} } } } }),
    ).toThrow(BlockError);
    expect(() =>
      loose("X", { media: { md: { states: { hover: { children: {} } } } } }),
    ).toThrow('X.media.md.states.hover: an entry cannot have "children"');
    expect(() => loose("X", { media: { md: { nth: { third: {} } } } })).toThrow(
      BlockError,
    );
  });

  it("accepts pseudo, states and nth in an @media and an @container block of web, and checks them", () => {
    expect(() =>
      loose("X", {
        web: {
          "@media (hover: hover)": {
            gap: 0,
            pseudo: { after: { opacity: 0 } },
            states: { hover: { opacity: 1 } },
            nth: { odd: { opacity: 1 } },
          },
          "@container c (min-width: 1rem)": {
            pseudo: { before: { web: { content: '""' } } },
          },
        },
      }),
    ).not.toThrow();
    expect(() =>
      loose("X", {
        web: { "@media (hover: hover)": { pseudo: { nope: {} } } },
      }),
    ).toThrow(BlockError);
    expect(() =>
      loose("X", { web: { "@media (hover: hover)": { pseudo: 1 } } }),
    ).toThrow('"pseudo" is not valid here');
    expect(() =>
      loose("X", {
        web: {
          "@media (hover: hover)": {
            pseudo: {
              after: { web: { content: "url(javascript:alert(1)); x" } },
            },
          },
        },
      }),
    ).toThrow(BlockError);
  });
});

describe("states, nth, media, web and native", () => {
  it("accepts each at the root, in a child and in a variant", () => {
    expect(() =>
      loose("X", {
        states: { hover: { opacity: 1 }, focusVisible: {}, pressed: {} },
        nth: {
          first: {},
          last: {},
          odd: {},
          even: {},
          notFirst: {},
          notLast: {},
        },
        media: {
          maxSm: {},
          sm: {},
          md: {},
          lg: {},
          xl: {},
          xxl: {},
          reducedMotion: {},
          print: {},
        },
        web: {
          cursor: "pointer",
          WebkitLineClamp: 2,
          "-webkit-box-orient": "vertical",
          "--card-border": "1px",
          "&::after": { content: '""' },
          "@keyframes spin": { to: { opacity: 1 } },
        },
        native: {
          elevation: 2,
          width: 16,
          hitSlop: 6,
          states: { pressed: { opacity: 0.5 } },
        },
        children: {
          a: {
            states: { hover: {} },
            nth: { last: {} },
            media: { md: {} },
            web: { "&:hover": {} },
            native: { elevation: 1 },
          },
        },
        variants: {
          v: { states: { hover: {} }, web: { cursor: "grab" }, children: {} },
        },
      }),
    ).not.toThrow();
  });

  it.each([
    [
      "states",
      "visited",
      "hover, focus, focusVisible, focusWithin, focusVisibleWithin, pressed, disabled, empty, invalid, delayedOpen, open",
    ],
    ["nth", "third", "first, last, odd, even, notFirst, notLast"],
    ["media", "xs", "maxSm, sm, md, lg, xl, xxl, reducedMotion, print"],
  ])(
    "refuses a name %s does not have, listing the ones it does",
    (group, name, names) => {
      expect(() => loose("X", { [group]: { [name]: {} } })).toThrow(
        `X.${group}: "${name}" is not one of ${names}`,
      );
      expect(() =>
        loose("X", { children: { a: { [group]: { [name]: {} } } } }),
      ).toThrow(`X.children.a.${group}: "${name}" is not one of`);
    },
  );

  it("refuses an entry that is not an object, and a group that is not", () => {
    expect(() => loose("X", { states: { hover: 5 } })).toThrow(
      "X.states.hover must be an object",
    );
    expect(() => loose("X", { nth: [] })).toThrow("X.nth must be an object");
  });

  it("holds an entry to style properties, pointing a web-only one at web", () => {
    expect(() =>
      loose("X", { states: { hover: { cursor: "pointer" } } }),
    ).toThrow('X.states.hover: "cursor" is web-only: write it in web');
    expect(() =>
      loose("X", { states: { hover: { web: { "&:hover": {} } } } }),
    ).toThrow("X.states.hover.web");
    expect(() => loose("X", { media: { md: { colr: 1 } } })).toThrow(
      'X.media.md: "colr" is not a style property',
    );
    expect(() => loose("X", { nth: { first: { web: {} } } })).toThrow(
      'X.nth.first: an entry cannot have "web"',
    );
    expect(() => loose("X", { nth: { first: { states: {} } } })).toThrow(
      'an entry cannot have "states"',
    );
  });

  it("lets every media entry hold web declarations and selector blocks, and no at-rule (#578, #580)", () => {
    expect(() =>
      loose("X", {
        children: {
          a: { media: { reducedMotion: { web: { animation: "none" } } } },
        },
        media: {
          md: { web: { gridTemplateAreas: '"a"', "--gap": "1rem" } },
          print: { web: { "& a::after": { content: '""' } } },
        },
      }),
    ).not.toThrow();
    expect(() =>
      loose("X", { media: { reducedMotion: { children: {} } } }),
    ).toThrow(
      'X.media.reducedMotion: an entry cannot have "children" (it holds style properties, web, pseudo, states and nth)',
    );
    expect(() =>
      loose("X", {
        media: { md: { web: { "@keyframes k": { to: {} } } } },
      }),
    ).toThrow(
      'X.media.md.web: "@keyframes k" is not valid in an entry of media: it holds declarations and "&" selector blocks',
    );
  });

  it("refuses a web key that is not a property, a selector block or an allowed at-rule", () => {
    expect(() => loose("X", { web: { "a b": 1 } })).toThrow(
      'X.web: "a b" is not a property name',
    );
    expect(() => loose("X", { web: { "& a": 1 } })).toThrow(
      'X.web: "& a" must be an object of declarations',
    );
    expect(() => loose("X", { web: { "@supports (x: y)": {} } })).toThrow(
      'only these blocks are valid in web: "@keyframes <name>", "@page <name>", "@container <name> (<condition>)", "@container <name> <breakpoint>" and "@media (<condition>)"',
    );
    expect(() => loose("X", { web: { "@container ": {} } })).toThrow("only");
    expect(() => loose("X", { web: "nope" })).toThrow(
      "X.web must be an object",
    );
  });

  it("allows @keyframes and @page in the root's web only, and @container anywhere (#580)", () => {
    expect(() =>
      loose("X", { children: { a: { web: { "@keyframes k": { to: {} } } } } }),
    ).toThrow("@keyframes is valid in the root's web only");
    expect(() =>
      loose("X", { variants: { v: { web: { "@keyframes k": { to: {} } } } } }),
    ).toThrow("X.variants.v.web: @keyframes is valid in the root's web only");
    expect(() =>
      loose("X", { children: { a: { web: { "@page p": {} } } } }),
    ).toThrow("@page is valid in the root's web only");
    expect(() =>
      loose("X", {
        web: { "@page p": { size: "letter" } },
        children: {
          a: { web: { "@container c (min-width: 1rem)": { gap: 0 } } },
        },
        variants: {
          v: { web: { "@container c (min-width: 1rem)": { gap: 0 } } },
        },
      }),
    ).not.toThrow();
    expect(() =>
      loose("X", { web: { "@container c (min-width: 1rem)": 1 } }),
    ).toThrow('"@container c (min-width: 1rem)" must be an object');
  });

  it("allows an @media block of web on any node and refuses a malformed one (#866)", () => {
    expect(() =>
      loose("X", {
        web: { "@media (min-width: 33rem)": { gap: 0, "&:hover": { gap: 1 } } },
        children: {
          a: {
            web: {
              "@media (min-width: 37.5rem) and (min-height: 46rem)": { gap: 0 },
            },
          },
        },
        variants: { v: { web: { "@media (hover: hover)": { gap: 0 } } } },
      }),
    ).not.toThrow();
    expect(() =>
      loose("X", { web: { "@media (width <= 48rem)": { gap: 0 } } }),
    ).not.toThrow();
    expect(() =>
      loose("X", { web: { "@media (aspect-ratio: 16/9)": { gap: 0 } } }),
    ).not.toThrow();
    [
      "@media (max-width: calc(100% - 1rem))",
      "@media (width > calc(2 * 20rem))",
      "@container site (width > calc(40rem + 1px))",
    ].forEach((key) => {
      expect(() => loose("X", { web: { [key]: { gap: 0 } } })).not.toThrow();
    });
    [
      "@media ",
      "@media print",
      "@media screen and (min-width: 1rem)",
      "@media (a) { b }",
      "@media (min-width: 1rem))",
      "@media ((a)",
      "@media (a; b)",
      "@media (a\\)",
      "@media (/*)",
      '@media ("x)',
      "@media (a */ b)",
      "@media (a\u0007b)",
      "@media (a)\r(b)",
      "@media (a\u00a0b)",
    ].forEach((key) => {
      expect(() => loose("X", { web: { [key]: {} } })).toThrow();
    });
    expect(() =>
      loose("X", { web: { "@media (min-width: 1rem)": 1 } }),
    ).toThrow('"@media (min-width: 1rem)" must be an object');
    expect(() => loose("X", { web: { "@media print": { gap: 0 } } })).toThrow(
      "needs a condition in parentheses",
    );
    expect(() =>
      loose("X", {
        web: { "@media (min-width: 1rem)": { "@media (a)": { gap: 0 } } },
      }),
    ).toThrow('"@media (a)" is not valid here');
    expect(() =>
      loose("X", { web: { "@media (min-width: 1rem)": { "gap x": 0 } } }),
    ).toThrow('"gap x" is not valid here');
    expect(() =>
      loose("X", {
        media: { md: { web: { "@media (min-width: 1rem)": { gap: 0 } } } },
      }),
    ).toThrow("is not valid in an entry of media");
  });

  it.each([
    ":root:has(&)",
    ":root &",
    "body:has(&)",
    "html:has(&)",
    ":root:has(& .x)",
    ":root:has(&), &",
    ":root:not(:has(&))",
  ])(
    "refuses %j in the root's web like any selector key: a block never sets anything on the document root (#1033)",
    (key) => {
      expect(() => loose("X", { web: { [key]: { page: "s" } } })).toThrow(
        "is not a property name",
      );
    },
  );

  it("refuses an @page with no name or a pseudo-page, a margin box that is not one, and an at-rule or selector block it cannot hold (#580)", () => {
    expect(() =>
      loose("X", { web: { "@page :first": { size: "a4" } } }),
    ).toThrow("needs a page name that is an identifier");
    expect(() => loose("X", { web: { "@page ": { size: "a4" } } })).toThrow(
      "only",
    );
    expect(() =>
      loose("X", { web: { "@page p": { "@top-middle-ish": { gap: 0 } } } }),
    ).toThrow('"@top-middle-ish" is not valid here');
    expect(() =>
      loose("X", { web: { "@page p": { "&:hover": { gap: 0 } } } }),
    ).toThrow('"&:hover" is not valid here');
    expect(() =>
      loose("X", {
        web: { "@container c (min-width: 1rem)": { "@media print": {} } },
      }),
    ).toThrow('"@media print" is not valid here');
    expect(() =>
      loose("X", { web: { "@container (min-width: 1rem)": {} } }),
    ).toThrow("needs a container name and a condition in parentheses");
    // a backslash, a comment or a quote in a container condition would leave the rule open
    ["c (a */ b)", "c (a\\)", "c (/*)", 'c ("x)', "c ((a)", "c (a))"].forEach(
      (prelude) => {
        expect(() =>
          loose("X", { web: { [`@container ${prelude}`]: {} } }),
        ).toThrow("needs a container name and a condition in parentheses");
      },
    );
    // a brace or a semicolon in the condition would end the rule early
    [
      "c (min-width: 1rem) { x",
      "c (min-width: 1rem; y: z)",
      "c (a) { b }",
    ].forEach((prelude) => {
      expect(() =>
        loose("X", { web: { [`@container ${prelude}`]: {} } }),
      ).toThrow("needs a container name and a condition in parentheses");
    });
    expect(() =>
      loose("X", {
        web: { "@page p": { size: "a4", "@top-center": { gap: 0 } } },
      }),
    ).not.toThrow();
  });

  it("takes a breakpoint's name in place of a container query's condition, and writes the breakpoint's query", () => {
    expect(() =>
      loose("X", { web: { "@container c lg": { gap: 0 } } }),
    ).not.toThrow();
    expect(() => loose("X", { web: { "@container c huge": {} } })).toThrow(
      "or a breakpoint",
    );
    expect(containerPrelude("site-header lg")).toBe(
      "site-header (min-width: 64rem)",
    );
    expect(containerPrelude("site-header maxSm")).toBe(
      "site-header (max-width: 40rem)",
    );
    expect(containerPrelude("c (min-width: 1rem)")).toBe("c (min-width: 1rem)");
    expect(containerPrelude("c constructor")).toBeUndefined();
  });

  it("refuses a native key that is not a native property, and hitSlop off the root", () => {
    expect(() => loose("X", { native: { cursor: "pointer" } })).toThrow(
      'X.native: "cursor" is not a native style property',
    );
    expect(() =>
      loose("X", { children: { a: { native: { hitSlop: 4 } } } }),
    ).toThrow("hitSlop is valid on the root only");
    expect(() =>
      loose("X", { variants: { v: { native: { hitSlop: 4 } } } }),
    ).toThrow("hitSlop is valid on the root only");
    expect(() => loose("X", { native: { states: { visited: {} } } })).toThrow(
      'X.native.states: "visited" is not one of',
    );
  });

  it("lets a state of the root or a variant nest the root's children, style properties only", () => {
    expect(() =>
      loose("X", {
        states: { hover: { opacity: 1, children: { a: { opacity: 0.5 } } } },
        children: { a: {} },
        variants: {
          v: { states: { pressed: { children: { a: { opacity: 0 } } } } },
        },
      }),
    ).not.toThrow();
  });

  it("refuses a state's child the block does not declare, a child with more than style, and children in a nested state", () => {
    expect(() =>
      loose("X", { states: { hover: { children: { nope: {} } } } }),
    ).toThrow(
      'X.states.hover.children: "nope" is not declared in the top-level children',
    );
    expect(() =>
      loose("X", {
        children: { a: {} },
        states: { hover: { children: { a: { nth: {} } } } },
      }),
    ).toThrow('X.states.hover.children.a: an entry cannot have "nth"');
    expect(() =>
      loose("X", {
        children: {
          a: { states: { hover: { states: { pressed: { children: {} } } } } },
        },
      }),
    ).toThrow(
      'X.children.a.states.hover.states.pressed: an entry cannot have "children"',
    );
    expect(() =>
      loose("X", { media: { md: { nth: { first: { children: {} } } } } }),
    ).toThrow('an entry cannot have "children"');
  });

  it("checks what a variant nests the same way", () => {
    expect(() =>
      loose("X", {
        children: { a: {} },
        variants: { v: { children: { a: { states: { nope: {} } } } } },
      }),
    ).toThrow('X.variants.v.children.a.states: "nope" is not one of');
  });
});

describe("the style keys", () => {
  it("lists every property once", () => {
    expect(new Set(UNIVERSAL_STYLE_KEYS).size).toBe(
      UNIVERSAL_STYLE_KEYS.length,
    );
  });

  it("accepts each of them at the root", () => {
    for (const key of UNIVERSAL_STYLE_KEYS) {
      expect(() => loose("X", { [key]: undefined })).not.toThrow();
    }
  });
});

describe("names", () => {
  it.each([
    ["iconOnly", "icon-only"],
    ["laneTitle", "lane-title"],
    ["bodyPadding", "body-padding"],
    ["size2xl", "size2xl"],
    ["h2Title", "h2-title"],
    ["primary", "primary"],
    ["span_3", "span-3"],
    ["xs_1", "xs-1"],
    ["aspect_4_5", "aspect-4-5"],
    ["lg_12Wide", "lg-12-wide"],
  ])("writes %s as %s", (key, kebab) => {
    expect(toKebab(key)).toBe(kebab);
  });

  it.each([
    "a",
    "primary",
    "iconOnly",
    "size2xl",
    "h2Title",
    "span_3",
    "aspect_4_5",
  ])("accepts the key %s", (key) => {
    expect(isValidKey(key)).toBe(true);
  });

  it.each([
    "",
    "Primary",
    "_a",
    "9a",
    "icon-only",
    "iconURL",
    "a b",
    "a_b",
    "a__3",
    "a_",
    "span_3_",
  ])("refuses the key %j", (key) => {
    expect(isValidKey(key)).toBe(false);
  });
});
