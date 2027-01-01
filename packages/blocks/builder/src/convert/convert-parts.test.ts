import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { groupLeft, type Note } from "./build-model.js";
import { readStylesheet, withoutGlobal } from "./read-stylesheet.js";
import {
  convertDeclaration,
  withoutHint,
  type Converted,
} from "./declaration.js";
import { toSource, newUsed, type Expr } from "./expr.js";
import { matchSelector } from "./selector.js";

const declare = (prop: string, value: string): Converted =>
  convertDeclaration({ prop, value, line: 1, file: "x.scss" }, () => undefined);

/** A converted declaration as the source it is written as. */
const written = (prop: string, value: string): string[] => {
  const converted = declare(prop, value);
  const used = newUsed();

  return converted.kind === "style"
    ? converted.entries.map(
        ([key, expr]) => `${key}: ${toSource(expr as Expr, used)}`,
      )
    : [`web ${converted.key}`];
};

describe("a reason", () => {
  it("keeps the parentheses of the quoted value and drops the trailing hint", () => {
    expect(
      withoutHint(
        '"var(--color-info)" is not a universal color (#hex, rgb(), "transparent" or a token)',
      ),
    ).toBe('"var(--color-info)" is not a universal color');
    expect(withoutHint("a border is a width (a length)")).toBe(
      "a border is a width",
    );
  });

  it("reports a var() of something that is not a token whole", () => {
    // `--color-error-inverse` is an alias the token sheet declares, not a token of the block core
    const converted = declare("color", "var(--color-error-inverse)");

    expect(converted).toMatchObject({
      kind: "web",
      reason: expect.stringContaining('"var(--color-error-inverse)"'),
    });
  });

  it("reads a var() of a token as the token: the vivid status tones are tokens", () => {
    expect(declare("color", "var(--color-success)")).toMatchObject({
      kind: "style",
    });
    expect(declare("border-color", "var(--color-warning)")).toMatchObject({
      kind: "style",
    });
  });
});

describe("a declaration", () => {
  it.each([
    ["padding", "0", ["padding: 0"]],
    [
      "padding",
      "var(--spacing-2, 0.5rem) var(--spacing-5, 1.25rem)",
      ["padding: [spacing[2], spacing[5]]"],
    ],
    [
      "border",
      "1px solid transparent",
      ['border: [1, "solid", "transparent"]'],
    ],
    [
      "background",
      "var(--md-sys-color-primary, var(--color-primary))",
      ["backgroundColor: color.primary"],
    ],
    [
      "outline",
      "3px solid #615b71",
      ["outlineWidth: 3", 'outlineStyle: "solid"', 'outlineColor: "#615b71"'],
    ],
    ["text-decoration", "none", ['textDecorationLine: "none"']],
    ["font-weight", "500", ['fontWeight: "500"']],
    ["opacity", "0.45", ["opacity: 0.45"]],
    ["min-height", "2.5rem", ['minHeight: "2.5rem"']],
    [
      "letter-spacing",
      "var(--md-sys-typescale-label-large-tracking, 0.0071em)",
      ["letterSpacing: type.labelLarge.tracking"],
    ],
    ["align-items", "center", ['alignItems: "center"']],
  ])("%s: %s is universal", (prop, value, expected) => {
    expect(written(prop, value)).toEqual(expected);
  });

  it.each([
    ["cursor", "pointer"],
    ["transition", "opacity 100ms ease"],
    ["padding", "8px"],
    ["width", "1em"],
    ["display", "inline-block"],
    ["color", "currentColor"],
    ["line-height", "1.5"],
    ["background", "url(a.png) no-repeat"],
    ["border", "none"],
    ["width", "calc(100% - 1rem)"],
    ["margin", "1rem !important"],
    ["color", "var(--md-sys-color-primary, red) !important"],
    ["padding", "var(--md-sys-color-primary)"],
  ])("%s: %s is written in web", (prop, value) => {
    expect(declare(prop, value).kind).toBe("web");
  });

  it("gives a reason for a property the block can say, and none for one it cannot", () => {
    const universal = declare("width", "1em");
    const only = declare("cursor", "pointer");

    expect(universal.kind === "web" && universal.reason).toContain(
      "universal length",
    );
    expect(only.kind === "web" && only.reason).toBeUndefined();
  });

  it("keeps the text of a web value, with a design token where there is one", () => {
    const converted = declare(
      "transition",
      "opacity var(--md-sys-motion-duration-short-2, 100ms) var(--md-sys-motion-easing-standard, ease)",
    );

    expect(converted.kind).toBe("web");
    expect(converted.kind === "web" && "parts" in converted.value).toBe(true);
  });
});

describe("a selector", () => {
  const root = "BHT__Demo";

  it.each([
    [".BHT__Demo", { scope: "root" }, { kind: "node" }],
    [".BHT__Demo__label", { scope: "child", child: "label" }, { kind: "node" }],
    [
      ".BHT__Demo--icon-only.BHT__Demo",
      { scope: "variant", variant: "iconOnly" },
      { kind: "node" },
    ],
    [
      ".BHT__Demo.BHT__Demo--icon-only",
      { scope: "variant", variant: "iconOnly" },
      { kind: "node" },
    ],
    [
      ".BHT__Demo--wide .BHT__Demo__body-text",
      { scope: "variantChild", variant: "wide", child: "bodyText" },
      { kind: "node" },
    ],
    [".BHT__Demo:hover", { scope: "root" }, { kind: "state", state: "hover" }],
    [
      ".BHT__Demo--wide.BHT__Demo:focus-visible",
      { scope: "variant", variant: "wide" },
      { kind: "state", state: "focusVisible" },
    ],
    [
      ".BHT__Demo__label:active",
      { scope: "child", child: "label" },
      { kind: "state", state: "pressed" },
    ],
    [
      ".BHT__Demo:not(:first-child)",
      { scope: "root" },
      { kind: "nth", nth: "notFirst" },
    ],
    [
      ".BHT__Demo__label:nth-child(odd)",
      { scope: "child", child: "label" },
      { kind: "nth", nth: "odd" },
    ],
    [
      ".BHT__Demo:hover .BHT__Demo__label",
      { scope: "root" },
      { kind: "nested", state: "hover", child: "label" },
    ],
    [
      ".BHT__Demo--span-3.BHT__Demo",
      { scope: "variant", variant: "span_3" },
      { kind: "node" },
    ],
    [
      ".BHT__Demo--aspect-4-5.BHT__Demo",
      { scope: "variant", variant: "aspect_4_5" },
      { kind: "node" },
    ],
    [
      ".BHT__Demo--wide .BHT__Demo__a-1",
      { scope: "variantChild", variant: "wide", child: "a_1" },
      { kind: "node" },
    ],
    [
      ".BHT__Demo::after",
      { scope: "root" },
      { kind: "pseudo", pseudo: "after" },
    ],
    [
      ".BHT__Demo::placeholder",
      { scope: "root" },
      { kind: "pseudo", pseudo: "placeholder" },
    ],
    [
      ".BHT__Demo:disabled",
      { scope: "root" },
      { kind: "state", state: "disabled" },
    ],
    [
      ".BHT__Demo:hover:not(:disabled)",
      { scope: "root" },
      {
        kind: "state",
        state: "hover",
        unless: { states: ["disabled"], variants: [] },
      },
    ],
    [
      ".BHT__Demo:hover:not(:disabled, .BHT__Demo--loading)",
      { scope: "root" },
      {
        kind: "state",
        state: "hover",
        unless: { states: ["disabled"], variants: ["loading"] },
      },
    ],
    [
      ".BHT__Demo:hover::after",
      { scope: "root" },
      { kind: "state", state: "hover", pseudo: "after" },
    ],
    [
      ".BHT__Demo:nth-child(3n + 2)",
      { scope: "root" },
      { kind: "nth", nth: "3n+2" },
    ],
    [
      ".BHT__Demo:last-child:not(:only-child)",
      { scope: "root" },
      { kind: "nth", nth: "lastOfMany" },
    ],
    [
      ".BHT__Demo:hover:not(:disabled)::after",
      { scope: "root" },
      {
        kind: "state",
        state: "hover",
        unless: { states: ["disabled"], variants: [] },
        pseudo: "after",
      },
    ],
  ])("%s is read", (selector, target, placement) => {
    expect(matchSelector(selector, root)).toMatchObject({ target, placement });
  });

  it.each([
    [".BHT__Demo--a.BHT__Demo--b", "two modifiers"],
    [
      ":root:has(.BHT__Demo)",
      "a block never does: the component that owns the printed content",
    ],
    [".BHT__Other", "does not start with the root"],
    [":root[data-theme=dark] .BHT__Demo", "does not start with the root"],
    [".BHT__Demo--icon-u-r-l.BHT__Demo", "camelCase"],
    [".BHT__Demo--wide .BHT__Demo__a-u-r-l", "camelCase"],
    [".BHT__DemoX", "does not start with the root"],
    [".Dark .BHT__Demo", "an ancestor is converted by hand"],
    [":root[data-theme=dark] .BHT__Demo", "an ancestor is converted by hand"],
  ])("%s has no place: %s", (selector, why) => {
    expect(matchSelector(selector, root)).toMatchObject({
      problem: expect.stringContaining(why),
    });
  });

  it.each([
    [".BHT__Demo a", "an element the renderer writes: make it a child"],
    [".BHT__Demo *", "an element the renderer writes: make it a child"],
    [
      ".BHT__Demo + .BHT__Demo",
      "`gap` on the parent, `nth` on the repeated child",
    ],
    [
      ".BHT__Demo > .BHT__Demo__a",
      "`gap` on the parent, `nth` on the repeated child",
    ],
    [
      ".BHT__Demo .ProseMirror",
      "another component renders: give that component a prop",
    ],
    [".BHT__Demo.BHT__Demo", "repeats the root class"],
    [
      ".BHT__Demo.BHT__Demo--on.BHT__Demo--off",
      "one variant, written for the combination",
    ],
    [".BHT__Demo__a .BHT__Demo__b", "write its styles on that child"],
    [
      ".BHT__Demo:hover:not([data-x])",
      "a child, a variant or a prop of the owning component",
    ],
    [".BHT__Demo[data-x]", "use a named state"],
  ])(
    "%s has no named key, and says what to do by hand: %s",
    (selector, why) => {
      expect(matchSelector(selector, root)).toMatchObject({
        problem: expect.stringContaining(why),
      });
    },
  );

  it.each([
    [
      ".BHT__Demo .BHT__Demo__a",
      { scope: "child", child: "a" },
      { kind: "node" },
    ],
    [
      ".BHT__Demo .BHT__Demo__a:hover",
      { scope: "child", child: "a" },
      { kind: "state", state: "hover" },
    ],
    [
      ".BHT__Demo .BHT__Demo__a::after",
      { scope: "child", child: "a" },
      { kind: "pseudo", pseudo: "after" },
    ],
    [
      ".BHT__Demo--wide.BHT__Demo .BHT__Demo__a",
      { scope: "variantChild", variant: "wide", child: "a" },
      { kind: "node" },
    ],
  ])(
    "%s is the block's own child, read as a move onto it",
    (selector, target, placement) => {
      expect(matchSelector(selector, root)).toMatchObject({
        target,
        placement,
        moved: true,
      });
    },
  );

  it("names the hand work only for a selector under an ancestor", () => {
    expect(matchSelector(".BHT__Other", root)).toMatchObject({
      problem: expect.not.stringContaining("ancestor"),
    });
    expect(matchSelector(".BHT__DemoX .BHT__Other", root)).toMatchObject({
      problem: expect.not.stringContaining("ancestor"),
    });
  });
});

describe("withoutGlobal", () => {
  it("takes the wrapper off a selector and keeps what it held, nested parentheses included", () => {
    expect(
      withoutGlobal(".A :global(.ProseMirror-selectednode) { x: 1 }"),
    ).toBe(".A .ProseMirror-selectednode { x: 1 }");
    expect(withoutGlobal(".A :global(.b:not(.c)) .d, .E :global(.f)")).toBe(
      ".A .b:not(.c) .d, .E .f",
    );
    expect(withoutGlobal(":global(.a :global(.b))")).toBe(".a .b");
    expect(withoutGlobal(".plain")).toBe(".plain");
  });
});

describe("readStylesheet", () => {
  it("resolves a bare @use in a partial of a subfolder against the stylesheet's own folder", () => {
    const folder = mkdtempSync(join(tmpdir(), "block-read-"));

    try {
      mkdirSync(join(folder, "parts"));
      writeFileSync(join(folder, "tones.scss"), "$ink: #123456;\n");
      writeFileSync(
        join(folder, "parts/ink.scss"),
        '@use "tones";\n.X { color: tones.$ink; }\n',
      );
      writeFileSync(join(folder, "x.module.scss"), '@use "./parts/ink";\n');
      const { rules } = readStylesheet(join(folder, "x.module.scss"), folder);

      expect(rules.flatMap(({ declarations }) => declarations)).toMatchObject([
        { prop: "color", value: "#123456" },
      ]);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});

describe("groupLeft", () => {
  it("makes the notes left from one line one, saying how many more it stands for, and keeps the others", () => {
    const note = (
      line: number,
      message: string,
      level: Note["level"] = "left",
    ): Note => ({ file: "x.scss", line, level, message });

    expect(
      groupLeft([
        note(3, "a"),
        note(3, "b"),
        note(3, "c", "web"),
        note(4, "d"),
      ]).map(({ message }) => message),
    ).toEqual(["a (and 1 more selector(s) from this line)", "c", "d"]);
  });
});
