import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { checkBlockFolder } from "./conventions.ts";
import { namedConditionOf, remedyFor } from "./selector-keys.ts";

const component = `
  import "./card.block.css";
  import { useBlock } from "@behivetech/blocks.core";
  import { card } from "./card.block.web";

  export const Card = ({ className, styles }) => {
    const [rootProps] = useBlock(card, {}, { className, styles });

    return <div {...rootProps} />;
  };
`;

const blockWith = (web: string): string => `
  import { defineBlock } from "@behivetech/blocks.core";

  export const card = defineBlock("BHT__Card", {
    display: "flex",
    web: { ${web} },
  });
`;

const OURS = [
  "selector-key",
  "media-condition-named",
  "stale-reaching-selectors",
  "web-not-in-place",
];
const check = (files: Record<string, string>, context = {}) =>
  checkBlockFolder(files, { folder: "src/card", ...context }).filter(
    ({ rule }) => OURS.includes(rule),
  );
const lint = (web: string, context = {}) =>
  check({ "card.block.ts": blockWith(web), "card.tsx": component }, context);

const rules = (web: string, context = {}): string[] =>
  lint(web, context).map(({ rule }) => rule);

describe("selector-key", () => {
  it.each([
    '"& .BHT__Card__title": { color: "red" }',
    '"& a": { color: "red" }',
    '"& > *": { margin: 0 }',
    '"&:hover .BHT__Card__title": { color: "red" }',
    '"&::after": { content: \'""\' }',
    '"&:hover:not(:disabled)::after": { opacity: 1 }',
    '"&&&": { minWidth: "8rem" }',
    '"&.BHT__Card--wide": { width: "10rem" }',
    '"& + &": { marginTop: 8 }',
    '"&[aria-invalid=true]": { color: "red" }',
    '":root:has(&)": { page: "sheet" }',
  ])(
    "fails %s, with the rule's name, the line and where the style goes",
    (web) => {
      const found = lint(web);

      assert.deepEqual(
        found.map(({ rule }) => rule),
        ["selector-key"],
      );
      assert.equal(found[0]?.line, 6);
      assert.match(found[0]?.message ?? "", /selector key/);
      assert.match(found[0]?.message ?? "", /reachingSelectors/);
    },
  );

  it("reads a key at any depth: a media entry, a state, a child, a variant, an at-rule block", () => {
    const text = `
      import { defineBlock } from "@behivetech/blocks.core";

      export const card = defineBlock("BHT__Card", {
        children: { title: { web: { "& a": { color: "red" } } } },
        variants: {
          wide: {
            states: { hover: { web: { "&::after": { content: '""' } } } },
            media: { md: { web: { "& li": { margin: 0 } } } },
          },
        },
        web: { "@container card (min-width: 33rem)": { "& b": { top: 0 } } },
      });
    `;
    const found = check({ "card.block.ts": text, "card.tsx": component });

    assert.deepEqual(
      found.map(({ line }) => line),
      [5, 8, 9, 12],
    );
    assert.ok(found.every(({ rule }) => rule === "selector-key"));
  });

  it("passes the named keys of a media entry and of an at-rule block, and still fails a selector key beside them", () => {
    const text = `
      import { defineBlock } from "@behivetech/blocks.core";

      export const card = defineBlock("BHT__Card", {
        media: {
          print: { pseudo: { before: { web: { display: "none" } } } },
          md: { nth: { first: { opacity: 1 } }, states: { open: { opacity: 1 } } },
        },
        web: {
          "@media (hover: hover)": {
            pseudo: { after: { opacity: 0 } },
            states: { hover: { opacity: 1 } },
            nth: { "3n+2": { opacity: 1 } },
          },
          "@container card (min-width: 33rem)": {
            pseudo: { before: { web: { content: '""' } } },
            "&::after": { opacity: 1 },
          },
        },
      });
    `;
    const found = check({ "card.block.ts": text, "card.tsx": component });

    assert.deepEqual(
      found.map(({ rule }) => rule),
      ["selector-key"],
    );
    assert.match(found[0]?.message ?? "", /&::after/);
  });

  it("passes the children an nth entry and a state of a child nest, in a child, a variant and a media query", () => {
    const text = `
      import { defineBlock } from "@behivetech/blocks.core";

      export const table = defineBlock("BHT__Table", {
        children: {
          bodyRow: {
            nth: { last: { children: { cell: { borderBottomWidth: 0 } } } },
            states: {
              hover: {
                children: { cell: { pseudo: { after: { opacity: 1 } } } },
              },
            },
          },
          cell: {},
        },
        variants: {
          dense: {
            children: {
              bodyRow: {
                nth: { first: { children: { cell: { opacity: 1 } } } },
                media: {
                  maxSm: { pseudo: { before: { opacity: 0 } } },
                },
              },
            },
          },
        },
      });
    `;

    assert.deepEqual(
      check({ "table.block.ts": text, "card.tsx": component }),
      [],
    );
  });

  it("passes declarations, custom properties, vendor properties and the at-rules", () => {
    assert.deepEqual(
      rules(
        `cursor: "pointer", "--card-border": "1px", WebkitLineClamp: 2, "@keyframes spin": { to: { opacity: 1 } }, "@media (pointer: coarse)": { minHeight: 44 }, "@container card (min-width: 33rem)": { flex: 1 }`,
      ),
      [],
    );
  });

  it("names where each kind of key goes", () => {
    assert.match(remedyFor("& .BHT__Card__title"), /child/);
    assert.match(remedyFor("& a"), /child/);
    assert.match(remedyFor("&:hover .BHT__Card__title"), /child/);
    assert.match(remedyFor("&.BHT__Card--wide"), /variant/);
    assert.match(remedyFor("&&&"), /styles/);
    assert.match(remedyFor("& + &"), /gap/);
    assert.match(remedyFor(":root:has(&)"), /print/);
    assert.match(remedyFor("&:hover:not(:disabled, :focus)"), /named key/);
    assert.match(remedyFor("&:hover, &:active"), /named key/);
    assert.match(remedyFor("&:nth-child(3n + 2)"), /named key/);
    assert.match(remedyFor("&[open]"), /open/);
  });
});

describe("reachingSelectors: the files that keep selector keys", () => {
  const PATH = "src/card/card.block.ts";
  const KEY = '"& a": { color: "red" }';
  const two = '"& a": { color: "red" }, "&::after": { content: \'""\' }';
  const entry = (keys: number) => ({
    reachingSelectors: { [PATH]: { reason: "styles engine HTML", keys } },
  });

  it("passes a listed file that has the number of selector keys it records", () => {
    assert.deepEqual(rules(KEY, entry(1)), []);
    assert.deepEqual(rules(two, entry(2)), []);
  });

  it("lists a file by its own path, not by another folder's", () => {
    assert.deepEqual(rules(KEY, { folder: "src/other", ...entry(1) }), [
      "selector-key",
    ]);
  });

  it("fails a listed file that gains a key, naming the new count", () => {
    const found = lint(two, entry(1));

    assert.deepEqual(
      found.map(({ rule }) => rule),
      ["selector-key"],
    );
    assert.match(found[0]?.message ?? "", /has 2 selector keys.*records 1/);
  });

  it("fails a listed file that has fewer keys than recorded, as a stale entry to lower", () => {
    const found = lint(KEY, entry(2));

    assert.deepEqual(
      found.map(({ rule }) => rule),
      ["stale-reaching-selectors"],
    );
    assert.match(found[0]?.message ?? "", /lower `keys` to 1/);
  });

  it("fails a listed file with no selector key, as a stale entry to remove", () => {
    const found = lint('cursor: "pointer"', entry(1));

    assert.deepEqual(
      found.map(({ rule }) => rule),
      ["stale-reaching-selectors"],
    );
    assert.match(found[0]?.message ?? "", /remove the entry/);
  });

  it("does not exempt a condition that a named key writes, or a web entry it cannot read", () => {
    assert.deepEqual(
      rules(`"@media (min-width: 48rem)": { margin: 0 }, ${KEY}`, entry(1)),
      ["media-condition-named"],
    );
    assert.deepEqual(rules(`"@media (pointer: coarse)": P, ${KEY}`, entry(1)), [
      "web-not-in-place",
    ]);
  });
});

describe("web-not-in-place: a selector cannot hide where the lint does not read", () => {
  it.each([
    [
      "a cast object",
      '"@media (pointer: coarse)": { "& .Other": { color: "red" } } as const',
    ],
    [
      "a satisfies object",
      '"@media (pointer: coarse)": { "& .Other": { color: "red" } } satisfies object',
    ],
    [
      "a parenthesized object",
      '"@media (pointer: coarse)": ({ "& .Other": { color: "red" } })',
    ],
    ["a variable", '"@media (pointer: coarse)": SHARED'],
    ["a call", '"@container card (min-width: 33rem)": shared()'],
    ["a variable for a selector key", '"&:hover": SHARED'],
    ["a getter", 'get "& .Other"() { return { color: "red" }; }'],
    ["a method", '"& .Other"() { return { color: "red" }; }'],
    ["a shorthand", "cursor"],
    [
      "a cast object under a declaration",
      'color: ({ "& a": { color: "red" } })',
    ],
  ])("fails %s", (_name, web) => {
    assert.ok(rules(web).includes("web-not-in-place"), web);
  });

  it("reads a getter or a variable for web itself and in a state", () => {
    const text = `
      import { defineBlock } from "@behivetech/blocks.core";

      export const card = defineBlock("BHT__Card", {
        states: { hover: { web: { "@media (pointer: coarse)": SHARED } } },
        web: { get "& a"() { return {}; } },
      });
    `;
    const found = check({ "card.block.ts": text, "card.tsx": component });

    assert.deepEqual(
      found.map(({ rule }) => rule),
      ["web-not-in-place", "web-not-in-place"],
    );
  });

  it("passes plain values: a token, a constant, a call, a template", () => {
    assert.deepEqual(
      rules(
        'cursor: "pointer", color: LINK, gap: gap(2), transition: css`opacity 1s`, "--x": tokens.a.b, "@media (pointer: coarse)": { minHeight: 44 }',
      ),
      [],
    );
  });
});

describe("media-condition-named", () => {
  it.each([
    ["@media (min-width: 40rem)", "sm"],
    ["@media (min-width:48rem)", "md"],
    ["@media (min-width: 64rem)", "lg"],
    ["@media (min-width: 80rem)", "xl"],
    ["@media (min-width: 96rem)", "xxl"],
    ["@media (max-width: 40rem)", "maxSm"],
    ["@media (prefers-reduced-motion: reduce)", "reducedMotion"],
    ["@media print", "print"],
    ["@container site-header (min-width: 64rem)", "lg"],
  ])("names %s as %s", (key, named) => {
    assert.equal(namedConditionOf(key), named);
  });

  it.each([
    "@media (min-width: 22rem)",
    "@media (max-width: 30rem)",
    "@media (pointer: coarse)",
    "@media (forced-colors: active)",
    "@media (min-width: 40rem) and (max-width: 64rem)",
    "@container site-header (max-width: 419px)",
    "@container site-header lg",
    "@keyframes spin",
    "cursor",
  ])("leaves %s alone", (key) => {
    assert.equal(namedConditionOf(key), null);
  });

  it("fails a string condition a named key writes, in a block", () => {
    const found = lint(`"@media (min-width: 48rem)": { margin: 0 }`);

    assert.deepEqual(
      found.map(({ rule }) => rule),
      ["media-condition-named"],
    );
    assert.match(found[0]?.message ?? "", /`md`/);
  });

  it("names the breakpoint of a container query", () => {
    const found = lint(`"@container card (min-width: 40rem)": { flex: 1 }`);

    assert.match(found[0]?.message ?? "", /@container card sm/);
  });
});

describe("remedyFor on a long near-miss key", () => {
  it("answers fast and with the right remedy", () => {
    const key = `&${".a--b--c".repeat(26)}:hover`;
    const started = performance.now();
    const remedy = remedyFor(key);

    assert.ok(performance.now() - started < 250);
    assert.match(remedy, /named key/);
    assert.match(remedyFor(`&${".a--b".repeat(26)}`), /variant/);
  });
});
