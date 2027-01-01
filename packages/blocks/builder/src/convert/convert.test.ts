import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { FLAT } from "./convert-fixtures.js";
import {
  built,
  compiled,
  convertFiles,
  differences,
  removeFolder,
  scratchFolder,
} from "./test-support.js";

const folder = scratchFolder();

afterAll(() => removeFolder(folder));

/** The 1-based line of the first line of `text` that contains `needle`. */
const lineOf = (text: string, needle: string): number =>
  text.split("\n").findIndex((line) => line.includes(needle)) + 1;

/** Converts `<name>.module.scss`, writes the block beside it, and returns what the builder makes of it. */
const convertAndBuild = async (name: string, scss: string) => {
  const result = await convertFiles(
    folder,
    { [`${name}.module.scss`]: scss },
    name,
  );

  writeFileSync(result.blockPath, result.blockText);

  return { result, css: await built(result.blockPath) };
};

describe("a stylesheet of root, child and modifier rules", () => {
  it("builds to CSS equivalent to the stylesheet's compiled CSS", async () => {
    const { css } = await convertAndBuild("flat", FLAT);
    // the reduced-motion `transition: none` is converted too (#578): it goes in `media.reducedMotion.web`
    const problems = differences(
      compiled(join(folder, "flat.module.scss")),
      css,
    );

    expect(problems).toEqual([]);
  });

  it("writes tokens, a hook-free definition and the variants in the order written", async () => {
    const { result } = await convertAndBuild("flat-text", FLAT);

    expect(result.blockText).toContain('defineBlock("Demo"');
    expect(result.blockText).toContain("gap: spacing[2]");
    expect(result.blockText).toContain("padding: [spacing[2], spacing[4]]");
    expect(result.blockText).toContain("color: color.onSurface");
    expect(result.blockText).toContain("outlineColor: color.secondary");
    expect(
      ["compact", "wide", "iconOnly", "disabled"].map((name) =>
        result.blockText.indexOf(`${name}: {`),
      ),
    ).toEqual(
      [
        ...["compact", "wide", "iconOnly", "disabled"].map((name) =>
          result.blockText.indexOf(`${name}: {`),
        ),
      ].sort((a, b) => a - b),
    );
    expect(result.blockText).toContain("a11y: { disabled: true }");
  });

  it("writes each selector of a selector list into its own child, with the list's declarations", async () => {
    const { result, css } = await convertAndBuild("flat-list", FLAT);
    const child = (name: string): string =>
      result.blockText.slice(result.blockText.indexOf(`${name}: {`));

    expect(child("title")).toMatch(
      /^title: \{[^{}]*web: \{ lineHeight: "1\.25" \}/,
    );
    expect(child("icon")).toMatch(
      /^icon: \{[^{}]*web: \{ lineHeight: "1\.25" \}/,
    );
    expect(css).toMatch(/\.Demo__title\s*\{[^}]*line-height: 1\.25/);
    expect(css).toMatch(/\.Demo__icon\s*\{[^}]*line-height: 1\.25/);
  });

  it("converts rules that come from another file's mixin through @use, and builds them as Sass does", async () => {
    const result = await convertFiles(
      folder,
      {
        "_shared.scss": `@mixin padded($size) {
  &__body {
    padding: $size;
    width: 1em;
  }

  &--wide {
    &.Mixed {
      width: 100%;
    }
  }
}
`,
        "mixed.module.scss": `@use "shared";

.Mixed {
  margin: 0;

  @include shared.padded(2rem);
}
`,
      },
      "mixed",
    );

    writeFileSync(result.blockPath, result.blockText);

    const css = await built(result.blockPath);

    expect(result.left).toBe(0);
    expect(result.blockText).toContain("body: {");
    expect(
      result.notes
        .filter((note) => note.level === "web")
        .map((note) => [note.file, note.line]),
    ).toEqual([[join(folder, "_shared.scss"), 4]]);
    expect(result.blockText).toContain("wide: { width: ");
    expect(
      differences(compiled(join(folder, "mixed.module.scss")), css),
    ).toEqual([]);
  });

  it("takes the root class of a stylesheet with no component from its first class, prefix included", async () => {
    const { result } = await convertAndBuild(
      "tooltip",
      `.BHT__Tooltip {
  display: block;

  &__arrow {
    width: 1rem;
  }
}
`,
    );

    expect(result.componentText).toBeUndefined();
    expect(result.blockText).toContain(
      'export const tooltip = defineBlock("BHT__Tooltip"',
    );
  });

  it("leaves a rule that writes a property twice in the stylesheet, since a block holds one value of a property", async () => {
    const fallback = `.Fb {
  display: flex;
  height: 100vh;
  height: 100dvh;
}
`;
    const { result, css } = await convertAndBuild("fallback", fallback);
    const left = result.notes.filter((note) => note.level === "left");

    expect(left).toHaveLength(1);
    expect(left[0]?.message).toContain("written twice in the rule");
    expect(css).not.toContain("100dvh");
    expect(result.blockText).not.toContain('"&"');
  });
});

describe("an @media (<condition>) rule", () => {
  const QUERIES = `.Q {
  color: var(--md-sys-color-on-surface, #1b1b1b);

  @media (min-width: 30rem) {
    color: green;
  }

  @media (hover: hover) and (pointer: fine) {
    cursor: pointer;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}
`;

  it("moves into the block's web hatch as an @media entry, and the stylesheet keeps nothing", async () => {
    const { result, css } = await convertAndBuild("queries", QUERIES);

    expect(result.left).toBe(0);
    expect(result.blockText).toContain('"@media (min-width: 30rem)"');
    expect(result.blockText).toContain(
      '"@media (hover: hover) and (pointer: fine)"',
    );
    expect(css).toContain("@media (hover: hover) and (pointer: fine)");
    expect(
      differences(compiled(join(folder, "queries.module.scss")), css),
    ).toEqual([]);
  });
});

describe("the order of @media (<condition>) rules", () => {
  const FLIP = `.Flip {
  color: red;

  @media (hover: hover) {
    color: blue;
  }

  @media (pointer: fine) {
    color: green;
  }

  @media (hover: hover) {
    color: black;
  }
}
`;
  const CONTAINER_FLIP = `.Cq {
  container: cq / inline-size;

  @container cq (min-width: 10rem) {
    color: blue;
  }

  @container cq (min-width: 20rem) {
    color: green;
  }

  @container cq (min-width: 10rem) {
    color: black;
  }
}
`;
  const AFTER_WIDTH = `.Aw {
  color: red;

  @media (min-width: 48rem) {
    color: blue;
  }

  @media (hover: hover) {
    color: green;
  }

  @media (pointer: fine) {
    color: black;
  }
}
`;

  it("keeps in the stylesheet a rule that merging a condition would make lose, as it does for the width keys", async () => {
    const { result } = await convertAndBuild("flip", FLIP);
    const left = result.notes.filter((note) => note.level === "left");

    expect(left.map((note) => note.line)).toEqual([lineOf(FLIP, "black") - 1]);
    expect(left[0]?.message).toContain("would lose");
    expect(result.left).toBe(1);
  });

  it("does the same for @container preludes", async () => {
    const { result } = await convertAndBuild("cq-flip", CONTAINER_FLIP);

    expect(result.left).toBe(1);
  });

  it("converts conditions written after a width key and in the block's order, to the CSS Sass compiles", async () => {
    const { result, css } = await convertAndBuild("after-width", AFTER_WIDTH);

    expect(result.left).toBe(0);
    expect(
      differences(compiled(join(folder, "after-width.module.scss")), css),
    ).toEqual([]);
  });
});

describe("what has no block form", () => {
  const ODD = `.Odd {
  color: var(--md-sys-color-on-surface, #1b1b1b);

  &--a {
    &.Odd {
      color: red;
    }
  }

  &--a.Odd--b {
    color: blue;
  }

  :root[data-theme="dark"] & {
    color: white;
  }

  @supports (display: grid) {
    display: grid;
  }

  @media screen and (min-width: 30rem) {
    color: green;
  }

  &__x {
    color: red;
  }

  &:hover .Odd__x {
    @media (min-width: 48rem) {
      color: red;
    }
  }
}
`;

  it("reports each rule it leaves in the stylesheet with its file and line, and writes nothing of it", async () => {
    const { result, css } = await convertAndBuild("odd", ODD);
    const left = result.notes.filter((note) => note.level === "left");
    const file = join(folder, "odd.module.scss");

    expect(left.map((note) => [note.file, note.line])).toEqual([
      [file, lineOf(ODD, "&--a.Odd--b")],
      [file, lineOf(ODD, ':root[data-theme="dark"] &')],
      [file, lineOf(ODD, "min-width: 30rem")],
      [file, lineOf(ODD, "min-width: 48rem")],
      [file, lineOf(ODD, "@supports")],
    ]);
    expect(left[0]?.message).toContain("two modifiers");
    expect(left[1]?.message).toContain("does not start with the root");
    expect(left[2]?.message).toContain("media keys");
    expect(left[2]?.message).toContain("@media (<condition>)");
    expect(left[3]?.message).toContain("nest no children");
    expect(left[4]?.message).toContain("@supports");
    expect(result.left).toBe(5);
    expect(css).not.toContain("blue");
    expect(css).not.toContain("white");
    expect(css).not.toContain("green");
  });

  it("writes the pseudo-element and the keyframes the block has a form for, and lists each with its line", async () => {
    const { result, css } = await convertAndBuild("flat-web", FLAT);
    const web = result.notes.filter((note) => note.level === "web");
    const lines = (needle: string): number[] =>
      web
        .filter((note) => note.message.includes(needle))
        .map((note) => note.line);

    expect(result.left).toBe(0);
    expect(result.blockText).toContain("pseudo: { after:");
    expect(result.blockText).not.toContain('"&');
    expect(css).toContain(".Demo::after");
    expect(lines("@keyframes demo-spin")).toEqual([
      lineOf(FLAT, "@keyframes demo-spin"),
    ]);
  });

  it("writes a value the block has no form for into web and says why", async () => {
    const scss = `.Plain {
  display: inline-block;
  width: 1em;
  border: 1px solid var(--color-border);
  border-top-color: transparent;
  color: currentColor;
}
`;
    const { result, css } = await convertAndBuild("plain", scss);
    const web = result.notes.filter((note) => note.level === "web");

    expect(web.map((note) => note.line)).toEqual([2, 3, 4, 5, 6]);
    expect(web[1]?.message).toContain("universal length");
    expect(web[3]?.message).toContain("order");
    expect(css).toContain("border-top-color: transparent");
    expect(css.indexOf("border: 1px solid var(--color-border)")).toBeLessThan(
      css.indexOf("border-top-color"),
    );
  });
});

describe("print, the phone breakpoint, container queries, pages and numbered modifiers (#580)", () => {
  const FEATURES = `@page sheet {
  size: letter;

  @top-left {
    content: "title";
  }
}

.Feat {
  display: flex;
  flex-flow: row wrap;
  container: feat / inline-size;
  animation: feat-in 200ms ease;

  @media (max-width: 40rem) {
    background-image: var(--feat-phone, none);
  }

  @media (min-width: 48rem) {
    grid-template-areas: "a b";
    flex-flow: column nowrap;
    --feat-gap: 1rem;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  @media print {
    max-width: none;
  }

  &--span-3 {
    &.Feat {
      grid-row-end: span 3;
    }
  }

  &--aspect-4-5 {
    &.Feat {
      aspect-ratio: 4 / 5;
    }
  }

  &__bar {
    padding: 0;

    @container feat (min-width: 64rem) {
      padding-inline: 2rem;
    }
  }
}

@keyframes feat-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}
`;

  it("converts every rule, writes each into the shape the contract names, and builds to equivalent CSS", async () => {
    const { result, css } = await convertAndBuild("feat", FEATURES);
    const text = result.blockText;

    expect(result.left).toBe(0);
    expect(text).toContain("maxSm: {");
    expect(text).toContain("print: {");
    expect(text).toContain('"@container feat (min-width: 64rem)"');
    expect(text).toContain('"@page sheet"');
    expect(text).toContain('"@top-left"');
    expect(text).toContain("span_3: {");
    expect(text).toContain("aspect_4_5: {");
    expect(css).toContain(".Feat--span-3.Feat");
    expect(css).toContain(".Feat--aspect-4-5.Feat");
    expect(
      differences(compiled(join(folder, "feat.module.scss")), css),
    ).toEqual([]);
  });

  it("splits flex-flow into its longhands, the one left out its initial value", async () => {
    const { result } = await convertAndBuild(
      "flow",
      `.Flow {
  flex-flow: wrap;
  &__a { flex-flow: column; }
  &__b { flex-flow: row wrap-reverse; }
}
`,
    );

    expect(result.blockText).toContain(
      'flexDirection: "row",\n  flexWrap: "wrap"',
    );
    expect(result.blockText).toContain(
      'a: { flexDirection: "column", flexWrap: "nowrap" }',
    );
    expect(result.blockText).toContain(
      'b: { flexDirection: "row", flexWrap: "wrap-reverse" }',
    );
    expect(result.left).toBe(0);
  });

  it("leaves an unnamed @page and a pseudo-page in the stylesheet, and an unnamed container query", async () => {
    const { result } = await convertAndBuild(
      "pages",
      `@page {
  margin: 1in;
}

@page :first {
  margin: 2in;
}

@page named {
  size: letter;
}

.Pg {
  display: block;

  @container (min-width: 10rem) {
    color: red;
  }
}
`,
    );
    const left = result.notes.filter((note) => note.level === "left");

    expect(result.left).toBe(3);
    expect(left.map((note) => note.message).join("\n")).toContain(
      "an unnamed page or a pseudo-page",
    );
    expect(left.map((note) => note.message).join("\n")).toContain(
      "a container query needs a name",
    );
    expect(result.blockText).toContain('"@page named"');
    expect(result.blockText).not.toContain("@page :first");
  });

  it("leaves a media rule that the block would write before a container rule it beats today (the container rules are written last)", async () => {
    const { result } = await convertAndBuild(
      "order-cq",
      `.Oc {
  &__a {
    @container oc (min-width: 40rem) {
      color: red;
    }

    @media (min-width: 48rem) {
      color: blue;
    }
  }
}
`,
    );
    const left = result.notes.filter((note) => note.level === "left");

    expect(left).toHaveLength(1);
    expect(left[0]?.message).toContain("would lose to it");
  });

  it("writes media rules by their key order, so a swap of two keys is reported and left", async () => {
    const { result } = await convertAndBuild(
      "order-media",
      `.Om {
  &__a {
    @media (min-width: 48rem) {
      color: red;
    }

    @media (min-width: 40rem) {
      color: blue;
    }
  }
}
`,
    );

    expect(result.notes.filter((note) => note.level === "left")).toHaveLength(
      1,
    );
  });

  it("writes a media or container rule on a state as the condition's own state, and leaves one on a state's child", async () => {
    const { result } = await convertAndBuild(
      "state-query",
      `.SQ {
  display: flex;

  &__x {
    color: blue;
  }

  &:hover {
    @container sq (min-width: 10rem) {
      color: red;
    }
  }

  &:hover .SQ__x {
    @container sq (min-width: 10rem) {
      color: red;
    }
  }
}
`,
    );

    expect(result.blockText).toContain('"@container sq (min-width: 10rem)"');
    expect(result.left).toBe(1);
    expect(
      result.notes.find((note) => note.level === "left")?.message,
    ).toContain("nest no children");
  });
});

describe("tokens and hooks", () => {
  const TOKENS = `.Tok {
  color: var(--tok-label-color, var(--md-sys-color-primary, var(--color-primary)));
  background: var(--md-sys-color-surface, #123456);
  font-family: var(--md-sys-typescale-label-large-font, var(--font-body));
}
`;

  it("turns a custom property that falls back to a token into a hook, and a token variable into the token", async () => {
    const { result } = await convertAndBuild("tok", TOKENS);

    expect(result.blockText).toContain(
      'const tokLabelColor = hook("tok-label-color", color.primary)',
    );
    expect(result.blockText).toContain("color: tokLabelColor");
    expect(result.blockText).toContain("backgroundColor: color.surface");
    expect(result.blockText).toContain("fontFamily: type.labelLarge.font");
  });

  it("says when a literal fallback is not the token's own value", async () => {
    const { result } = await convertAndBuild("tok-drift", TOKENS);

    expect(result.notes.some((note) => note.message.includes("#123456"))).toBe(
      true,
    );
  });
});

describe("what Sass expands", () => {
  it("converts the compiled result of a mixin and a loop, and notes where they are", async () => {
    const scss = `@mixin pad($n) {
  padding: $n;
}

.Exp {
  @include pad(0.5rem);

  @each $name, $size in (sm: 0.25rem, lg: 1rem) {
    &--#{$name} {
      &.Exp {
        margin: $size;
      }
    }
  }
}
`;
    const { result, css } = await convertAndBuild("exp", scss);

    expect(css).toContain("padding: 0.5rem");
    expect(css).toContain(".Exp--sm.Exp");
    expect(css).toContain(".Exp--lg.Exp");
    expect(
      result.notes
        .filter((note) => note.message.includes("expanded by Sass"))
        .map((note) => note.line),
    ).toEqual([6, 8]);
    expect(readFileSync(join(folder, "exp.module.scss"), "utf8")).toBe(scss);
  });
});

describe("reduced motion keeps the order the stylesheet wrote (#578)", () => {
  const motion = (body: string): string => `.Demo {
  color: var(--md-sys-color-on-surface, #1b1b1b);

  @media (prefers-reduced-motion: reduce) {
${body}
  }
}
`;

  it("keeps a longhand after the shorthand it follows: both go in the entry's web", async () => {
    const scss = motion(
      "    border: thin solid;\n    border-top-color: var(--md-sys-color-primary, #6750a4);",
    );
    const { result, css } = await convertAndBuild("motion-family", scss);

    expect(result.left).toBe(0);
    expect(
      differences(compiled(join(folder, "motion-family.module.scss")), css),
    ).toEqual([]);
    expect(css.indexOf("border: thin solid")).toBeLessThan(
      css.indexOf("border-top-color"),
    );
  });

  it("lets the last rule win across the entry's style and web, in both orders", async () => {
    const twice = (first: string, second: string): string => `.Demo {
  color: var(--md-sys-color-on-surface, #1b1b1b);

  @media (prefers-reduced-motion: reduce) {
    ${first};
  }

  @media (prefers-reduced-motion: reduce) {
    ${second};
  }
}
`;
    const cases = {
      "motion-after": twice("width: 1em", "width: 2rem"),
      "motion-before": twice("width: 2rem", "width: 1em"),
    };

    for (const [name, scss] of Object.entries(cases)) {
      const { result, css } = await convertAndBuild(name, scss);

      expect(result.left, name).toBe(0);
      expect(
        differences(compiled(join(folder, `${name}.module.scss`)), css),
        name,
      ).toEqual([]);
    }
  });

  it("converts a web-only declaration after a universal one of another property", async () => {
    const { result, css } = await convertAndBuild(
      "motion-plain",
      motion("    opacity: 0.5;\n    animation: none;"),
    );

    expect(result.left).toBe(0);
    expect(result.blockText).toContain(
      'reducedMotion: { opacity: 0.5, web: { animation: "none" } }',
    );
    expect(
      differences(compiled(join(folder, "motion-plain.module.scss")), css),
    ).toEqual([]);
  });
});

describe("a unitless property", () => {
  it("keeps a line clamp a number, as the builder writes it: the two read one list", async () => {
    const result = await convertFiles(
      folder,
      {
        "clamp.module.scss": `.Clamp {\n  display: -webkit-box;\n  -webkit-line-clamp: 3;\n  orphans: 2;\n}\n`,
      },
      "clamp",
    );

    // in the web hatch under its CSS name; before the one list it was the string "3"
    expect(result.blockText).toContain(`"-webkit-line-clamp": 3,`);
    expect(result.blockText).toContain("orphans: 2");
  });
});
