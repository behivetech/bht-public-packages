import { describe, expect, it } from "vitest";
import { BuildError } from "./build-error.js";
import { specificity } from "./convert/specificity.js";
import { renderBlocks } from "./render-css.js";
import { compileBlock } from "./rules.js";

/*
 * The named keys of a node (contract 984, sections 3 to 8): `pseudo`, the extended `states`, `unless`, `nth` formulas
 * and `inside`. Each builds to the selector the key it replaces would have, in the contract's cascade order.
 */

const compile = (definition: Record<string, unknown>, name = "BHT__Demo") =>
  compileBlock(name, definition, "demo.block.ts");

const selectors = (definition: Record<string, unknown>): string[] =>
  compile(definition).rules.map((rule) => rule.selector);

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

/** What a rule is, for a comparison: its selector, its specificity, its place and its declarations. */
const shape = (definition: Record<string, unknown>): string[] =>
  compile(definition).rules.map(
    (rule, index) =>
      `${index} ${rule.selector} (${specificity(rule.selector)}) { ${rule.declarations.join("; ")} }`,
  );

/** The differences between two definitions' rules, rule by rule: empty when they build to the same CSS. */
const differences = (
  one: Record<string, unknown>,
  other: Record<string, unknown>,
): string[] => {
  const [a, b] = [shape(one), shape(other)];
  const found: string[] = [];

  for (let at = 0; at < Math.max(a.length, b.length); at += 1) {
    if (a[at] !== b[at])
      found.push(`${a[at] ?? "(none)"} != ${b[at] ?? "(none)"}`);
  }

  return found;
};

describe("pseudo", () => {
  it.each([
    ["before", "::before"],
    ["after", "::after"],
    ["placeholder", "::placeholder"],
    ["selection", "::selection"],
    ["backdrop", "::backdrop"],
    ["detailsMarker", "::-webkit-details-marker"],
  ])("writes %s as .BHT__Demo%s", (name, selector) => {
    expect(selectors({ pseudo: { [name]: { opacity: 0.5 } } })).toEqual([
      `.BHT__Demo${selector}`,
    ]);
  });

  it("writes the pseudo-elements in the table's order, whatever order they are written in, and a web entry after the style", () => {
    const out = compile({
      pseudo: {
        after: { opacity: 1, web: { content: '""' } },
        before: { opacity: 0.5 },
      },
    });

    expect(out.rules.map((rule) => rule.selector)).toEqual([
      ".BHT__Demo::before",
      ".BHT__Demo::after",
    ]);
    expect(out.rules[1]?.declarations).toEqual(["opacity: 1", 'content: ""']);
  });

  it("refuses a name that is not a pseudo-element, listing the ones there are", () => {
    expect(message({ pseudo: { marker: {} } })).toContain(
      "BHT__Demo.pseudo.marker: is not one of before, after, placeholder, selection, backdrop, detailsMarker",
    );
  });

  it("sits on a child, a variant and a state, writing the state's after the node's own", () => {
    expect(
      selectors({
        children: { icon: { pseudo: { after: { opacity: 1 } } } },
        variants: { on: { pseudo: { before: { opacity: 1 } } } },
        states: { hover: { pseudo: { after: { opacity: 1 } } } },
        pseudo: { before: { opacity: 1 } },
      }),
    ).toEqual([
      ".BHT__Demo::before",
      ".BHT__Demo:hover::after",
      ".BHT__Demo__icon::after",
      ".BHT__Demo--on.BHT__Demo::before",
    ]);
  });
});

describe("the extended states", () => {
  it.each([
    ["hover", ":hover"],
    ["focus", ":focus"],
    ["focusVisible", ":focus-visible"],
    ["focusWithin", ":focus-within"],
    ["focusVisibleWithin", ":has(:focus-visible)"],
    ["pressed", ":active"],
    ["disabled", ":disabled"],
    ["empty", ":empty"],
    ["invalid", "[aria-invalid=true]"],
    ["delayedOpen", "[data-state=delayed-open]"],
  ])("writes %s as .BHT__Demo%s", (name, selector) => {
    expect(selectors({ states: { [name]: { opacity: 0.5 } } })).toEqual([
      `.BHT__Demo${selector}`,
    ]);
  });

  it("writes the states in the contract's order, whatever order they are written in", () => {
    expect(
      selectors({
        states: {
          delayedOpen: { opacity: 1 },
          pressed: { opacity: 1 },
          disabled: { opacity: 1 },
          focus: { opacity: 1 },
          hover: { opacity: 1 },
        },
      }),
    ).toEqual([
      ".BHT__Demo:hover",
      ".BHT__Demo:focus",
      ".BHT__Demo:active",
      ".BHT__Demo:disabled",
      ".BHT__Demo[data-state=delayed-open]",
    ]);
  });

  it("holds web declarations beside the style, and nests a state in a state", () => {
    const out = compile({
      states: {
        hover: {
          opacity: 0.9,
          web: { cursor: "pointer" },
          states: { pressed: { opacity: 0.8 } },
        },
      },
    });

    expect(out.rules.map((rule) => rule.selector)).toEqual([
      ".BHT__Demo:hover",
      ".BHT__Demo:hover:active",
    ]);
    expect(out.rules[0]?.declarations).toEqual([
      "opacity: 0.9",
      "cursor: pointer",
    ]);
  });

  it("restyles a child while the state holds", () => {
    expect(
      selectors({
        children: { label: {} },
        states: { hover: { children: { label: { opacity: 0.5 } } } },
      }),
    ).toEqual([".BHT__Demo:hover .BHT__Demo__label"]);
  });
});

describe("unless", () => {
  it("writes one :not() holding every state and variant, so the specificity is the key it replaces", () => {
    const out = compile({
      variants: { loading: {} },
      states: {
        hover: {
          opacity: 0.5,
          unless: { states: ["disabled", "focus"], variants: ["loading"] },
        },
      },
    });
    const [rule] = out.rules;

    expect(rule?.selector).toBe(
      ".BHT__Demo:hover:not(:disabled, :focus, .BHT__Demo--loading)",
    );
    // the class, :hover and one :not() counting its most specific argument: what `&:hover:not(...)` is
    expect(specificity(rule?.selector ?? "")).toBe(3_000);
  });

  it("refuses a variant the block does not have, and a state it does not name", () => {
    expect(
      message({
        states: { hover: { unless: { variants: ["gone"] } } },
      }),
    ).toContain('"gone"');
    expect(
      message({ states: { hover: { unless: { states: ["visited"] } } } }),
    ).toContain('"visited"');
  });
});

describe("unless on a child, and a selector block in an entry that holds declarations only", () => {
  it("refuses unless.variants on a child, where the modifier class is not on the element", () => {
    expect(
      message({
        variants: { busy: {} },
        children: {
          action: { states: { hover: { unless: { variants: ["busy"] } } } },
        },
      }),
    ).toContain("only valid on the root and on a variant");
  });

  it("accepts unless.variants on the root and on a variant", () => {
    expect(
      selectors({
        variants: {
          busy: {},
          wide: {
            states: { hover: { opacity: 1, unless: { variants: ["busy"] } } },
          },
        },
        states: { hover: { opacity: 1, unless: { variants: ["busy"] } } },
      }),
    ).toEqual([
      ".BHT__Demo:hover:not(.BHT__Demo--busy)",
      ".BHT__Demo--wide.BHT__Demo:hover:not(.BHT__Demo--busy)",
    ]);
  });

  it.each([
    ["a state", { states: { hover: { web: { "&::after": { opacity: 1 } } } } }],
    [
      "a pseudo-element",
      { pseudo: { after: { web: { "@media print": {} } } } },
    ],
  ])(
    "refuses a selector block or an at-rule in the web of %s, never drops it",
    (_name, definition) => {
      expect(message(definition)).toContain("holds declarations only");
    },
  );
});

describe("nth formulas and lastOfMany", () => {
  it.each([
    ["3n", ":nth-child(3n)"],
    ["3n+2", ":nth-child(3n + 2)"],
    ["lastOfMany", ":last-child:not(:only-child)"],
  ])("writes %s as .BHT__Demo%s", (name, selector) => {
    expect(selectors({ nth: { [name]: { opacity: 0.5 } } })).toEqual([
      `.BHT__Demo${selector}`,
    ]);
  });

  it.each(["0n", "n", "3n+0", "-2n", "3n + 2", "03n", "3m"])(
    "refuses %s, which is not a formula",
    (name) => {
      expect(message({ nth: { [name]: { opacity: 1 } } })).toContain(
        "is not a named position",
      );
    },
  );
});

describe("inside", () => {
  const sheet = { name: "BHT__Sheet", definition: { variants: { print: {} } } };

  it("writes .Anc--variant, then the node's selector, after the node's own rules and before its media", () => {
    const out = compile({
      opacity: 1,
      inside: [{ block: sheet, variant: "print", opacity: 0.5 }],
      media: { print: { opacity: 0.2 } },
    });

    expect(out.rules.map((rule) => rule.selector)).toEqual([
      ".BHT__Demo",
      ".BHT__Sheet--print .BHT__Demo",
      ".BHT__Demo",
    ]);
  });

  it("names the entry when the variant is not one the other block has", () => {
    expect(
      message({ inside: [{ block: sheet, variant: "dark", opacity: 1 }] }),
    ).toContain("inside[0]");
  });

  it("names the entry when the block is not a block definition", () => {
    expect(
      message({ inside: [{ block: "BHT__Sheet", variant: "print" }] }),
    ).toContain("inside[0]");
  });

  it("refuses a variant name that is not a valid key, so nothing of it reaches the CSS", () => {
    const evil = "x</style><script>{}*{display:none}a";
    const fake = { name: "Other", definition: { variants: { [evil]: {} } } };

    expect(
      message({ inside: [{ block: fake, variant: evil, opacity: 1 }] }),
    ).toContain("inside[0]");
    expect(
      message({
        inside: [
          {
            block: { name: "Other{}", definition: { variants: { a: {} } } },
            variant: "a",
          },
        ],
      }),
    ).toContain("inside[0]");
  });

  it("refuses a selector, a state and a child in an entry: it holds style properties and web only", () => {
    expect(
      message({
        inside: [{ block: sheet, variant: "print", states: { hover: {} } }],
      }),
    ).toContain("inside[0]");
  });
});

describe("the document root", () => {
  it("is refused as any selector key: a block never sets anything on it", () => {
    expect(message({ web: { ":root:has(&)": { page: "sheet" } } })).toContain(
      '":root:has(&)" is not a property name',
    );
  });
});

describe("a fixture written with selector keys and with named keys (contract 984, section 3)", () => {
  const withSelectorKeys = {
    children: { label: {} },
    variants: { loading: {} },
    opacity: 1,
    web: {
      "&::before": { opacity: 0.1, content: '""' },
      "&::after": { content: '""' },
      "&:hover": { opacity: 0.9, cursor: "pointer" },
      "&:hover:not(:disabled, .BHT__Demo--loading)": { opacity: 0.8 },
      "&:focus": { outlineStyle: "solid" },
      "&:focus-visible": { outlineWidth: 3 },
      "&:disabled": { opacity: 0.4 },
      "&:nth-child(3n + 2)": { opacity: 0.7 },
    },
  };
  const withNamedKeys = {
    children: { label: {} },
    variants: { loading: {} },
    opacity: 1,
    states: {
      hover: {
        opacity: 0.9,
        web: { cursor: "pointer" },
      },
      focus: { web: { outlineStyle: "solid" } },
      focusVisible: { outlineWidth: 3 },
      disabled: { opacity: 0.4 },
    },
    nth: { "3n+2": { opacity: 0.7 } },
    pseudo: {
      before: { opacity: 0.1, web: { content: '""' } },
      after: { web: { content: '""' } },
    },
  };

  it("builds to the same rules, with the same specificity, in the order the named keys give", () => {
    // the selector keys are written in the order the named keys build: nth, states, pseudo
    const ordered = {
      ...withSelectorKeys,
      web: {
        "&:nth-child(3n + 2)": { opacity: 0.7 },
        "&:hover": { opacity: 0.9, cursor: "pointer" },
        "&:focus": { outlineStyle: "solid" },
        "&:focus-visible": { outlineWidth: 3 },
        "&:disabled": { opacity: 0.4 },
        "&::before": { opacity: 0.1, content: '""' },
        "&::after": { content: '""' },
      },
    };

    expect(differences(ordered, withNamedKeys)).toEqual([]);
  });

  it("sees an unless written as a state's own rule: a missing :not() is a difference", () => {
    const named = {
      ...withNamedKeys,
      states: {
        ...withNamedKeys.states,
        hover: {
          opacity: 0.9,
          web: { cursor: "pointer" },
          unless: { states: ["disabled"], variants: ["loading"] },
        },
      },
    };
    const keyed = {
      ...withSelectorKeys,
      web: {
        "&:nth-child(3n + 2)": { opacity: 0.7 },
        "&:hover:not(:disabled, .BHT__Demo--loading)": {
          opacity: 0.9,
          cursor: "pointer",
        },
        "&:focus": { outlineStyle: "solid" },
        "&:focus-visible": { outlineWidth: 3 },
        "&:disabled": { opacity: 0.4 },
        "&::before": { opacity: 0.1, content: '""' },
        "&::after": { content: '""' },
      },
    };

    expect(differences(keyed, named)).toEqual([]);
    expect(
      differences(keyed, {
        ...named,
        states: {
          ...named.states,
          hover: { opacity: 0.9, web: { cursor: "pointer" } },
        },
      }),
    ).not.toEqual([]);
  });

  it("fails on a changed declaration, a changed order and a changed specificity", () => {
    const base = {
      states: { hover: { opacity: 0.5 }, focus: { opacity: 0.4 } },
    };

    expect(
      differences(base, {
        states: { hover: { opacity: 0.6 }, focus: { opacity: 0.4 } },
      }),
    ).toHaveLength(1);
    expect(
      differences(base, {
        web: { "&:focus": { opacity: 0.4 }, "&:hover": { opacity: 0.5 } },
      }),
    ).not.toEqual([]);
    expect(
      differences(base, {
        states: { hover: { opacity: 0.5 }, focus: { opacity: 0.4 } },
        pseudo: { after: { opacity: 1 } },
      }),
    ).not.toEqual([]);
    expect(
      differences(
        { web: { "&:hover": { opacity: 0.5 } } },
        { web: { "&&:hover": { opacity: 0.5 } } },
      ),
    ).not.toEqual([]);
  });

  it("also holds the other states and pseudo-elements, a state's own pseudo, nested states and the dev forms the contract names", () => {
    const children = { thumb: {}, label: {} };
    const variants = { disabled: {}, open: {}, error: {} };
    const keyed = {
      children,
      variants,
      opacity: 1,
      web: {
        "&:nth-child(3n + 2)": { opacity: 0.7 },
        "&:last-child:not(:only-child)": { opacity: 0.6 },
        "&:focus-visible:active": { opacity: 0.45 },
        "&:focus-within:not(.BHT__Demo--error) .BHT__Demo__label": {
          opacity: 0.8,
        },
        "&:has(:focus-visible)": { outlineWidth: 2 },
        "&:active": { opacity: 0.4 },
        "&:empty": { display: "none" },
        "&[aria-invalid=true]:not(:disabled, :focus-visible, .BHT__Demo--disabled, .BHT__Demo--open)":
          { opacity: 0.3 },
        "&[data-state=delayed-open]": { opacity: 0.2 },
        "&::placeholder": { opacity: 0.5 },
        "&::selection": { opacity: 0.4 },
        "&::backdrop": { opacity: 0.3 },
        "&::-webkit-details-marker": { display: "none" },
        "&:hover:not(:disabled) .BHT__Demo__thumb::after": { opacity: 0.5 },
        "&:active::after": { opacity: 0.1 },
      },
    };
    const named = {
      children,
      variants,
      opacity: 1,
      nth: { "3n+2": { opacity: 0.7 }, lastOfMany: { opacity: 0.6 } },
      states: {
        hover: {
          unless: { states: ["disabled"] },
          children: { thumb: { pseudo: { after: { opacity: 0.5 } } } },
        },
        focusVisible: { states: { pressed: { opacity: 0.45 } } },
        focusWithin: {
          unless: { variants: ["error"] },
          children: { label: { opacity: 0.8 } },
        },
        focusVisibleWithin: { outlineWidth: 2 },
        pressed: { opacity: 0.4, pseudo: { after: { opacity: 0.1 } } },
        empty: { display: "none" },
        invalid: {
          opacity: 0.3,
          unless: {
            states: ["disabled", "focusVisible"],
            variants: ["disabled", "open"],
          },
        },
        delayedOpen: { opacity: 0.2 },
      },
      pseudo: {
        placeholder: { opacity: 0.5 },
        selection: { opacity: 0.4 },
        backdrop: { opacity: 0.3 },
        detailsMarker: { display: "none" },
      },
    };

    expect(differences(keyed, named)).toEqual([]);
  });

  it("writes the CSS of both as one text", () => {
    expect(
      renderBlocks([compile(withNamedKeys)]).replace(/\s+/g, " "),
    ).toContain(".BHT__Demo:focus { outline-style: solid; }");
  });
});
