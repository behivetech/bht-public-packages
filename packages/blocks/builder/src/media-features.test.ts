import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  buildBlockFileWithReport,
  nativePathFor,
  renderBlockOutputs,
} from "./build-file.js";
import { BuildError } from "./build-error.js";
import { renderBlocks } from "./render-css.js";
import { compileBlock } from "./rules.js";

const scratch = mkdtempSync(join(tmpdir(), "block-media-"));

writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const compile = (definition: Record<string, unknown>) =>
  compileBlock("BHT__Demo", definition, "demo.block.ts");

/** The CSS the blocks render, with the whitespace as one space (Prettier lays the file out when it is written). */
const css = (definition: Record<string, unknown>): string =>
  renderBlocks([compile(definition)]).replace(/\s+/g, " ");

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

describe("max-width and print media (#580)", () => {
  it("writes maxSm as the sm breakpoint's max-width, first, and print as @media print, last", () => {
    const { rules } = compile({
      opacity: 1,
      media: {
        print: { width: "10rem" },
        md: { width: "20rem" },
        maxSm: { width: "5rem" },
      },
    });

    expect(rules.map((rule) => rule.media)).toEqual([
      undefined,
      "(max-width: 40rem)",
      "(min-width: 48rem)",
      "print",
    ]);
  });

  it("writes the web declarations and selector blocks of every media entry, after its style properties", () => {
    const { rules } = compile({
      media: {
        md: {
          gap: "1rem",
          web: { gridTemplateAreas: '"a b"', "--cols": "3" },
        },
        print: {
          web: { colorScheme: "light", "& a::after": { content: '" (x)"' } },
        },
      },
    });

    expect(rules).toEqual([
      {
        selector: ".BHT__Demo",
        declarations: ["gap: 1rem", 'grid-template-areas: "a b"', "--cols: 3"],
        media: "(min-width: 48rem)",
      },
      {
        selector: ".BHT__Demo",
        declarations: ["color-scheme: light"],
        media: "print",
      },
      {
        selector: ".BHT__Demo a::after",
        declarations: ['content: " (x)"'],
        media: "print",
      },
    ]);
  });

  it("refuses an at-rule in the web of a media entry", () => {
    expect(
      message({ media: { print: { web: { "@page x": { size: "a4" } } } } }),
    ).toContain(
      "BHT__Demo.media.print.web.@page x: is an at-rule, which is not valid here",
    );
  });
});

describe("@media blocks in web (#866)", () => {
  const WIDE = "@media (min-width: 37.5rem) and (min-height: 46rem)";

  it("writes the media rule with the block's selectors after its base and width media rules, before reduced motion, print and its container rules", () => {
    const definition = {
      padding: 0,
      media: {
        md: { padding: "1rem" },
        reducedMotion: { padding: "0.5rem" },
        print: { padding: "0.25rem" },
      },
      web: {
        "@container site (min-width: 64rem)": { gap: "3rem" },
        [WIDE]: { gap: "2rem", "&:hover": { opacity: 1 } },
      },
    };
    const text = css(definition);

    expect(compile(definition).rules).toEqual([
      { selector: ".BHT__Demo", declarations: ["padding: 0"] },
      {
        selector: ".BHT__Demo",
        declarations: ["padding: 1rem"],
        media: "(min-width: 48rem)",
      },
      {
        selector: ".BHT__Demo",
        declarations: ["gap: 2rem"],
        media: "(min-width: 37.5rem) and (min-height: 46rem)",
      },
      {
        selector: ".BHT__Demo:hover",
        declarations: ["opacity: 1"],
        media: "(min-width: 37.5rem) and (min-height: 46rem)",
      },
      {
        selector: ".BHT__Demo",
        declarations: ["padding: 0.5rem"],
        media: "(prefers-reduced-motion: reduce)",
      },
      {
        selector: ".BHT__Demo",
        declarations: ["padding: 0.25rem"],
        media: "print",
      },
      {
        selector: ".BHT__Demo",
        declarations: ["gap: 3rem"],
        container: "site (min-width: 64rem)",
      },
    ]);
    expect(text).toContain(
      "@media (min-width: 37.5rem) and (min-height: 46rem) { .BHT__Demo {",
    );
    expect(text.indexOf("@media (min-width: 48rem)")).toBeLessThan(
      text.indexOf(WIDE),
    );
    expect(text.indexOf(WIDE)).toBeLessThan(
      text.indexOf("prefers-reduced-motion"),
    );
    expect(text.indexOf("@media print")).toBeLessThan(
      text.indexOf("@container"),
    );
  });

  it("writes it for a child and a variant", () => {
    const text = css({
      children: { bar: { web: { "@media (hover: hover)": { opacity: 1 } } } },
      variants: { on: { web: { "@media (hover: hover)": { opacity: 0 } } } },
    });

    expect(text).toContain("@media (hover: hover) { .BHT__Demo__bar {");
    expect(text).toContain(
      "@media (hover: hover) { .BHT__Demo--on.BHT__Demo {",
    );
  });

  it("writes calc() conditions in @media and @container as given", () => {
    const text = css({
      web: {
        "@media (max-width: calc(100% - 1rem))": { gap: "1rem" },
        "@container site (width > calc(40rem + 1px))": { gap: "2rem" },
      },
    });

    expect(text).toContain("@media (max-width: calc(100% - 1rem)) {");
    expect(text).toContain("@container site (width > calc(40rem + 1px)) {");
  });

  it("refuses a malformed condition and a member that is not a declaration or a selector block", () => {
    expect(message({ web: { "@media ": { gap: 0 } } })).toContain(
      "needs a condition in parentheses",
    );
    expect(message({ web: { "@media print": { gap: 0 } } })).toContain(
      "needs a condition in parentheses",
    );
    // an escape, a comment, a quote or a control character would leave the rule open or reach the report
    [
      "(a\\)",
      "(/*)",
      "(a */ b)",
      '("x)',
      "(a\u0007b)",
      "(a)\r(b)",
      "(a\u00a0b)",
      "(a))",
    ].forEach((condition) => {
      expect(
        message({ web: { [`@media ${condition}`]: { gap: 0 } } }),
      ).toContain("needs a condition in parentheses");
    });
    expect(message({ web: { "@container c (a\\)": { gap: 0 } } })).toContain(
      "needs a container name and a condition",
    );
    expect(message({ web: { "@media (min-width: 1rem)": 1 } })).toContain(
      "must be an object",
    );
    expect(
      message({ web: { "@media (min-width: 1rem)": { "@media (a)": {} } } }),
    ).toContain("is an at-rule, which is not valid here");
  });
});

describe("container queries and pages in web (#580)", () => {
  it("writes an @container block of a child after the child's own rules and its media", () => {
    const text = css({
      children: {
        bar: {
          padding: 0,
          media: { md: { padding: "1rem" } },
          web: {
            "@container site (min-width: 64rem)": {
              paddingInline: "2rem",
              "&:hover": { opacity: 1 },
            },
          },
        },
      },
    });

    expect(text.indexOf("@media (min-width: 48rem)")).toBeLessThan(
      text.indexOf("@container site (min-width: 64rem)"),
    );
    expect(
      compile({
        children: {
          bar: {
            web: {
              "@container site (min-width: 64rem)": {
                paddingInline: "2rem",
                "&:hover": { opacity: 1 },
              },
            },
          },
        },
      }).rules,
    ).toEqual([
      {
        selector: ".BHT__Demo__bar",
        declarations: ["padding-inline: 2rem"],
        container: "site (min-width: 64rem)",
      },
      {
        selector: ".BHT__Demo__bar:hover",
        declarations: ["opacity: 1"],
        container: "site (min-width: 64rem)",
      },
    ]);
    expect(text).toContain(
      "@container site (min-width: 64rem) { .BHT__Demo__bar {",
    );
  });

  it("writes an @page block with its declarations and margin boxes", () => {
    const text = css({
      web: {
        "@page sheet": {
          size: "letter",
          margin: "0.5in",
          "@top-left": { content: '"title"', color: "GrayText" },
        },
      },
    });

    expect(text).toContain(
      '@page sheet { size: letter; margin: 0.5in; @top-left { content: "title"; color: GrayText; } }',
    );
  });

  it("refuses a container query with no condition, an unknown at-rule, and @page off the root", () => {
    expect(message({ web: { "@container ": { gap: 0 } } })).toContain(
      "needs a container name and a condition",
    );
    expect(
      message({ web: { "@container (min-width: 1rem)": { gap: 0 } } }),
    ).toContain("needs a container name and a condition");
    expect(message({ web: { "@page :first": { size: "a4" } } })).toContain(
      "is not an @page block with a page name",
    );
    expect(
      message({ web: { "@page p": { "@top-middle-ish": { gap: 0 } } } }),
    ).toContain("is not a margin box of @page");
    expect(message({ web: { "@supports (x: y)": {} } })).toContain(
      "only these blocks are valid in web: @keyframes <name>, @page <name>, @container",
    );
    expect(
      message({ children: { a: { web: { "@page x": { size: "a4" } } } } }),
    ).toContain("@keyframes and @page are valid in the root's web only");
  });
});

describe("web values in print (#580)", () => {
  it("writes orphans and widows as counts, not px", () => {
    const { rules } = compile({
      media: { print: { web: { orphans: 3, widows: 2 } } },
    });

    expect(rules[0]?.declarations).toEqual(["orphans: 3", "widows: 2"]);
  });
});

describe("numbered variants (#580)", () => {
  it("writes an underscore before a digit as a hyphen in the class name", () => {
    const { rules } = compile({
      variants: {
        span_3: { gap: 0 },
        aspect_4_5: { gap: 0 },
        md_2: { children: {} },
      },
    });

    expect(rules.map((rule) => rule.selector)).toEqual([
      ".BHT__Demo--span-3.BHT__Demo",
      ".BHT__Demo--aspect-4-5.BHT__Demo",
    ]);
  });
});

describe("what native does with them (#580)", () => {
  it("writes maxSm into the native plan, leaves print and the web-only keys out, and reports them", async () => {
    const file = join(scratch, "features.block.ts");

    writeFileSync(
      file,
      `export const demo = { name: "BHT__Feat", definition: {
        opacity: 1,
        media: { maxSm: { opacity: 0.5 }, print: { opacity: 0.1, web: { colorScheme: "light" } } },
        web: {
          "@page sheet": { size: "letter" },
          "@container c (min-width: 1rem)": { gap: "1rem" },
          "@media (min-width: 33rem)": { gap: "2rem" },
        },
      } };\n`,
    );
    const { report } = await buildBlockFileWithReport(file);
    const native = (await renderBlockOutputs(file))[
      nativePathFor(file)
    ] as string;
    const text = report.map((line) => line.replace(`${file}: `, ""));

    expect(native).toContain("maxSm");
    expect(native).not.toContain("print");
    expect(text).toEqual([
      "BHT__Feat.web.@page sheet: @page sheet is written to the CSS; native has no pages (skipped on native)",
      "BHT__Feat.web.@container c (min-width: 1rem): @container c (min-width: 1rem) is written to the CSS as a container query (skipped on native)",
      "BHT__Feat.web.@media (min-width: 33rem): @media (min-width: 33rem) is written to the CSS as a media query (skipped on native)",
      "BHT__Feat.media.print: the print entry is written to the CSS; native has no print (skipped on native)",
      "BHT__Feat.media.print.web.colorScheme: a web-only declaration under print (skipped on native)",
    ]);
  });
});
