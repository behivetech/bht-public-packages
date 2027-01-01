import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
import { describe, expect, it } from "vitest";
import { compileBlock } from "./rules.js";

const demo = defineBlock("BHT__Demo", {
  display: "flex",
  alignItems: "center",
  padding: ["0.5rem", "1rem"],
  borderRadius: 8,
  children: {
    label: { fontWeight: "600" },
    laneTitle: { opacity: 1 },
  },
  variants: {
    primary: { backgroundColor: "#64558f" },
    iconOnly: {
      paddingInline: 0,
      children: { label: { display: "flex", opacity: 0.5 } },
    },
    size2xl: { minHeight: "3rem" },
  },
});

const rules = compileBlock(demo.name, demo.definition, "demo.block.ts").rules;

const byKey = Object.fromEntries(
  rules.map((rule) => [rule.selector, rule.declarations]),
);

describe("a block with root styles, children and variants with nested children", () => {
  it("writes one rule per part, in the order of the contract: root, children, then each variant and its children", () => {
    expect(rules.map((rule) => rule.selector)).toEqual([
      ".BHT__Demo",
      ".BHT__Demo__label",
      ".BHT__Demo__lane-title",
      ".BHT__Demo--primary.BHT__Demo",
      ".BHT__Demo--icon-only.BHT__Demo",
      ".BHT__Demo--icon-only .BHT__Demo__label",
      ".BHT__Demo--size2xl.BHT__Demo",
    ]);
  });

  it("writes the root's declarations in the order written, with the units the contract fixes", () => {
    expect(byKey[".BHT__Demo"]).toEqual([
      "display: flex",
      "align-items: center",
      "padding: 0.5rem 1rem",
      "border-radius: 8px",
    ]);
  });

  it("writes the kebab-case names for camelCase keys, `.Root--mod.Root` for a variant and `.Root--mod .Root__child` for a nested child", () => {
    expect(byKey[".BHT__Demo__lane-title"]).toEqual(["opacity: 1"]);
    expect(byKey[".BHT__Demo--primary.BHT__Demo"]).toEqual([
      "background-color: #64558f",
    ]);
    expect(byKey[".BHT__Demo--icon-only.BHT__Demo"]).toEqual([
      "padding-inline: 0",
    ]);
    expect(byKey[".BHT__Demo--icon-only .BHT__Demo__label"]).toEqual([
      "display: flex",
      "opacity: 0.5",
    ]);
  });

  it("keeps a digit attached to the word before it", () => {
    expect(byKey[".BHT__Demo--size2xl.BHT__Demo"]).toEqual([
      "min-height: 3rem",
    ]);
  });
});

describe("the groups of a node, in the order of contract 3.3", () => {
  const out = compileBlock(
    "BHT__Order",
    {
      color: "#000000",
      web: {
        cursor: "pointer",
        "&::after": { content: '""' },
        "@keyframes spin": { to: { transform: "rotate(1turn)" } },
      },
      states: { pressed: { opacity: 0.5 }, hover: { opacity: 0.9 } },
      nth: { notFirst: { marginTop: "1rem" } },
    },
    "order.block.ts",
  );

  it("writes declarations (universal, then web), nth, states in the contract's order (hover before pressed), web selector blocks", () => {
    expect(out.rules.map((rule) => rule.selector)).toEqual([
      ".BHT__Order",
      ".BHT__Order:not(:first-child)",
      ".BHT__Order:hover",
      ".BHT__Order:active",
      ".BHT__Order::after",
    ]);
    expect(out.rules[0]?.declarations).toEqual([
      "color: #000000",
      "cursor: pointer",
    ]);
  });

  it("collects the root's keyframes apart, to be written last", () => {
    expect(out.keyframes).toEqual([
      {
        name: "spin",
        frames: [{ key: "to", declarations: ["transform: rotate(1turn)"] }],
      },
    ]);
  });
});

describe("a web selector block", () => {
  it("replaces every & with the node's selector, so a selector list keeps both parts", () => {
    const out = compileBlock(
      "BHT__List",
      {
        variants: {
          on: { web: { "&:hover, &:focus-visible": { opacity: 0.5 } } },
        },
        web: { "&:hover, &:focus-visible": { opacity: 1 } },
      },
      "list.block.ts",
    );

    expect(out.rules.map((rule) => rule.selector)).toEqual([
      ".BHT__List:hover, .BHT__List:focus-visible",
      ".BHT__List--on.BHT__List:hover, .BHT__List--on.BHT__List:focus-visible",
    ]);
  });
});

describe("a css value in web", () => {
  const written = (value: unknown): readonly string[] =>
    compileBlock("BHT__Css", { web: { transform: value } }, "css.block.ts")
      .rules[0]?.declarations ?? [];
  const { motion } = tokens;

  it("writes a zero, a number and a string value as they are, and a token as its var()", () => {
    expect(written(css`scale(${0})`)).toEqual(["transform: scale(0)"]);
    expect(written(css`translate(${"50%"}, ${1.5})`)).toEqual([
      "transform: translate(50%, 1.5)",
    ]);
    expect(written(css`opacity ${motion.durationShort2}`)).toEqual([
      "transform: opacity var(--md-sys-motion-duration-short-2, 100ms)",
    ]);
  });

  it("writes a multi-line value and a quoted string as written, and refuses a CSS escape", () => {
    expect(written(css`"x" ${motion.durationShort2}`)).toEqual([
      'transform: "x" var(--md-sys-motion-duration-short-2, 100ms)',
    ]);
    expect(
      written(css`
      a
      b
    `),
    ).toEqual(["transform: \n      a\n      b\n    "]);
    expect(() => written(css`"\201C"`)).toThrow(/css\.block\.ts/);
  });

  it.each([
    ["a NaN", css`scale(${Number.NaN})`],
    ["text that ends the declaration", css`a ${"x; } .y { z"}`],
    [
      "a part that closes what the text opened",
      css`url('${"a') } body { x:y; url('b"}')`,
    ],
    ["text with an open quote", css`a ${"'x"}`],
    ["text with a comment", css`a /* ${"x"}`],
  ])("refuses %s as a part", (_name, value) => {
    expect(() => written(value)).toThrow(
      /css\.block\.ts: BHT__Css\.web\.transform/,
    );
  });
});

describe("keyframes", () => {
  it("accepts a comma-separated list of frames", () => {
    const out = compileBlock(
      "BHT__Frames",
      {
        web: {
          "@keyframes pulse": {
            "0%, 100%": { opacity: 1 },
            "50%": { opacity: 0 },
          },
        },
      },
      "frames.block.ts",
    );

    expect(out.keyframes[0]?.frames.map((frame) => frame.key)).toEqual([
      "0%, 100%",
      "50%",
    ]);
  });
});

describe("vars", () => {
  const withVars = defineBlock("BHT__WithVars", {
    vars: { image: "with-vars-image" },
    children: { label: { vars: { accent: "with-vars-accent" } } },
    opacity: 1,
  });

  it("writes no rule of its own: the names only say what a component may set", () => {
    const { rules } = compileBlock(
      withVars.name,
      withVars.definition,
      "vars.block.ts",
    );

    expect(JSON.stringify(rules)).not.toContain("with-vars");
  });

  it("refuses a bad custom property name at build time, naming the file and the key", () => {
    const bad = { padding: 4, vars: { image: "--x" } };

    expect(() =>
      compileBlock("BHT__Bad", bad as never, "bad.block.ts"),
    ).toThrow(/bad\.block\.ts.*vars/);
  });

  it("refuses vars under a variant's children at build time", () => {
    const bad = {
      children: { label: {} },
      variants: { on: { children: { label: { vars: { accent: "x" } } } } },
    };

    expect(() =>
      compileBlock("BHT__Bad", bad as never, "bad.block.ts"),
    ).toThrow(/not valid under a variant/);
  });

  it("refuses vars in a variant", () => {
    const bad = { variants: { a: { vars: { image: "x" } } } };

    expect(() =>
      compileBlock("BHT__Bad", bad as never, "bad.block.ts"),
    ).toThrow(/variant cannot have "vars"|vars/);
  });
});
