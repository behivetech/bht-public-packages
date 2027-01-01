import { writeFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { convertDeclaration } from "./declaration.js";
import { isImportant, put } from "./model.js";
import { importanceDiffers, overlap } from "./overlap.js";
import { propsOf } from "./keep.js";
import {
  built,
  convertFiles,
  removeFolder,
  scratchFolder,
} from "./test-support.js";

/*
 * A rule written on its own child (`.Root .Root__x`) loses a class of specificity, so the converter leaves it in the
 * stylesheet when another rule would then win where it does not today. Three things changed the winner without the
 * order check seeing it: `!important`, a logical property against its physical twin, and a quoted string whose
 * whitespace differs.
 */

const folder = scratchFolder();

afterAll(() => removeFolder(folder));

const convert = async (name: string, scss: string) => {
  const result = await convertFiles(
    folder,
    { [`${name}.module.scss`]: scss },
    name,
  );

  writeFileSync(result.blockPath, result.blockText);

  return {
    result,
    css: await built(result.blockPath),
    left: result.notes.filter((note) => note.level === "left"),
  };
};

const lineOf = (text: string, needle: string): number =>
  text.split("\n").findIndex((line) => line.includes(needle)) + 1;

const sheet = (root: string, body: string): string =>
  `.${root} {\n  display: flex;\n\n${body}\n}\n`;

describe("a moved rule and an `!important` declaration", () => {
  const cases: ReadonlyArray<readonly [string, string, string]> = [
    [
      "the child's own rule is important",
      "  &__x {\n    color: red !important;\n  }\n\n  & &__x {\n    color: blue;\n  }",
      "red",
    ],
    [
      "the moved rule is important",
      "  & &__x {\n    color: red !important;\n  }\n\n  &__x {\n    color: blue;\n  }",
      "blue",
    ],
    [
      "a state's rule is important",
      "  &__x:hover {\n    color: red !important;\n  }\n\n  & &__x:hover {\n    color: blue;\n  }",
      "red",
    ],
    [
      "a pseudo-element's rule is important",
      "  &__x::after {\n    color: red !important;\n  }\n\n  & &__x::after {\n    color: blue;\n  }",
      "red",
    ],
    [
      "a modifier's rule is important",
      "  &--on {\n    .Imp {\n      &__x {\n        color: red !important;\n      }\n    }\n  }\n\n  & &__x {\n    color: blue;\n  }",
      "red",
    ],
  ];

  it.each(cases)(
    "is left in the stylesheet, and the important one still wins: %s",
    async (name, body, winner) => {
      const scss = sheet("Imp", body);
      const { result, left } = await convert(
        `imp-${name.replace(/\W+/g, "-")}`,
        scss,
      );

      expect(left.length).toBeGreaterThan(0);
      expect(result.left).toBeGreaterThan(0);
      expect(result.blockText).toContain(winner);
      expect(left.map((note) => note.line)).toContain(lineOf(scss, "& &__x"));
    },
  );

  it("still moves a rule whose other rule sets no property in common", async () => {
    const { left, result } = await convert(
      "imp-free",
      sheet(
        "Free",
        "  &__x {\n    color: red !important;\n  }\n\n  & &__x {\n    gap: 1rem;\n  }",
      ),
    );

    expect(left).toEqual([]);
    expect(result.left).toBe(0);
  });

  it("still moves a rule when both set the property important", async () => {
    const { left, result } = await convert(
      "imp-both",
      sheet(
        "Both",
        "  &__x {\n    color: red !important;\n  }\n\n  & &__x {\n    color: blue !important;\n  }",
      ),
    );

    expect(left).toEqual([]);
    expect(result.left).toBe(0);
    expect(result.blockText).toContain("blue !important");
    expect(result.blockText).not.toContain("red");
  });

  it("says importance is why two rules on one node stay, not that the kept one wins today", async () => {
    const { left, result } = await convert(
      "imp-reason",
      sheet(
        "Reason",
        "  &__x {\n    opacity: 0.5 !important;\n  }\n\n  &__x {\n    opacity: 0.8;\n  }",
      ),
    );
    const message = left.map((note) => note.message).join("\n");

    expect(result.left).toBeGreaterThan(0);
    expect(message).toContain("!important");
    expect(message).not.toContain("wins over");
  });

  it("never lets a value without `!important` replace one with it", () => {
    const into = new Map<string, { text: string }>();

    put(into, new Map(), "color", { text: "red !important" });
    put(into, new Map(), "color", { text: "blue" });

    expect(into.get("color")).toEqual({ text: "red !important" });

    put(into, new Map(), "color", { text: "green !important" });

    expect(into.get("color")).toEqual({ text: "green !important" });
  });
});

describe("a moved rule and a logical or physical counterpart", () => {
  const cases: ReadonlyArray<readonly [string, string]> = [
    [
      "the child's own rule",
      "  & &__x {\n    width: 10rem;\n  }\n\n  &__x {\n    inline-size: 20rem;\n  }",
    ],
    [
      "a state's rule",
      "  & &__x:hover {\n    min-height: 10rem;\n  }\n\n  &__x:hover {\n    min-block-size: 20rem;\n  }",
    ],
    [
      "a modifier's rule",
      "  &--on {\n    .Log {\n      &__x {\n        inline-size: 20rem;\n      }\n    }\n  }\n\n  & &__x {\n    width: 10rem;\n  }",
    ],
    [
      "a margin side",
      "  & &__x {\n    margin-left: 1rem;\n  }\n\n  &__x {\n    margin-inline-start: 2rem;\n  }",
    ],
    [
      "an inset side",
      "  & &__x {\n    left: 1rem;\n  }\n\n  &__x {\n    inset-inline-start: 2rem;\n  }",
    ],
    [
      "a radius corner",
      "  & &__x {\n    border-top-left-radius: 1px;\n  }\n\n  &__x {\n    border-start-start-radius: 2px;\n  }",
    ],
  ];

  it.each(cases)("is left in the stylesheet: %s", async (name, body) => {
    const { left, result } = await convert(
      `log-${name.replace(/\W+/g, "-")}`,
      sheet("Log", body),
    );

    expect(left.length).toBeGreaterThan(0);
    expect(result.left).toBeGreaterThan(0);
  });

  it("still moves a rule whose other rule sets a different property", async () => {
    const { left, result } = await convert(
      "log-free",
      sheet(
        "LogFree",
        "  & &__x {\n    width: 10rem;\n  }\n\n  &__x {\n    color: red;\n  }",
      ),
    );

    expect(left).toEqual([]);
    expect(result.left).toBe(0);
  });

  it("reads the pairs as data", () => {
    expect(overlap("width", "inline-size")).toBe(true);
    expect(overlap("maxHeight", "max-block-size")).toBe(true);
    expect(overlap("width", "min-inline-size")).toBe(false);
    expect(overlap("width", "color")).toBe(false);
    expect(overlap("width", "height")).toBe(false);
    expect(overlap("minWidth", "min-height")).toBe(false);
    expect(overlap("max-width", "max-height")).toBe(false);
    expect(overlap("inline-size", "block-size")).toBe(false);
    expect(overlap("height", "inline-size")).toBe(true);
    expect(overlap("width", "block-size")).toBe(true);
    expect(overlap("min-width", "max-inline-size")).toBe(false);
    expect(overlap("width", "width")).toBe(true);
  });

  it("moves a rule that sets width when another sets height", async () => {
    const { left, result } = await convert(
      "log-axes",
      sheet(
        "Axes",
        "  & &__x {\n    width: 10rem;\n  }\n\n  &__x {\n    height: 20rem;\n  }",
      ),
    );

    expect(left).toEqual([]);
    expect(result.left).toBe(0);
  });

  it("does not refuse a variant that sets width followed by :hover that sets height", async () => {
    const { left, result } = await convert(
      "log-hover-axes",
      sheet(
        "HoverAxes",
        "  &--big {\n    &.HoverAxes {\n      width: 3rem;\n    }\n  }\n\n  &:hover {\n    height: 2rem;\n  }",
      ),
    );

    expect(left).toEqual([]);
    expect(result.left).toBe(0);
  });
});

describe("a moved rule and a quoted string that differs in whitespace", () => {
  const moved = (content: string, other: string): string =>
    sheet(
      "Ws",
      `  & &__x::after {\n    content: "${content}";\n  }\n\n  &__x::after {\n    content: "${other}";\n  }`,
    );

  it("is left in the stylesheet when the two strings differ", async () => {
    const { left, result } = await convert("ws-differ", moved("a  b", "a b"));

    expect(left.length).toBeGreaterThan(0);
    expect(result.left).toBeGreaterThan(0);
    expect(result.blockText).not.toContain("a  b");
  });

  it("still moves a rule whose string is the same", async () => {
    const { left, result } = await convert("ws-same", moved("a b", "a b"));

    expect(left).toEqual([]);
    expect(result.left).toBe(0);
  });

  it("folds whitespace outside a string and keeps it inside", () => {
    const props = propsOf([
      { prop: "margin", value: "1rem\n   2rem", line: 1, file: "x" },
      { prop: "content", value: '"a  b"  "c"', line: 2, file: "x" },
    ]);

    expect(props.get("margin")).toBe("1rem 2rem");
    expect(props.get("content")).toBe('"a  b" "c"');
  });
});

describe("importance as data", () => {
  it("reads a trailing important flag only", () => {
    expect(isImportant("red !important")).toBe(true);
    expect(isImportant("red")).toBe(false);
    expect(
      importanceDiffers(
        { props: new Map([["width", "1rem !important"]]) },
        { props: new Map([["inline-size", "2rem"]]) },
      ),
    ).toBe(true);
  });
});

describe("the importance reason, from either side", () => {
  it("names the line of the other rule, not its own, when the order check keeps the moved rule", async () => {
    const scss = sheet(
      "Line",
      "  & &__x {\n    opacity: 0.5 !important;\n  }\n\n  &__x {\n    opacity: 0.8;\n  }",
    );
    const { left } = await convert("imp-line", scss);
    const movedLine = lineOf(scss, "& &__x");
    const plainLine = lineOf(scss, "  &__x {");
    const note = left.find((entry) => entry.line === movedLine);

    expect(note?.message).toContain(`at line ${plainLine}`);
    expect(note?.message).not.toContain(`at line ${movedLine}`);
    expect(note?.message).toContain("!important");
    expect(note?.message).not.toContain("wins over");
  });

  it.each([
    [
      "the kept rule is important",
      "  @supports (display: grid) {\n    &__x {\n      opacity: 0.5 !important;\n    }\n  }\n\n  & &__x {\n    opacity: 0.8;\n  }",
    ],
    [
      "the moved rule is important",
      "  @supports (display: grid) {\n    &__x {\n      opacity: 0.5;\n    }\n  }\n\n  & &__x {\n    opacity: 0.8 !important;\n  }",
    ],
  ])(
    "gives importance, not specificity, as the reason a rule stays beside a kept rule: %s",
    async (name, body) => {
      const { left, result } = await convert(
        `imp-loss-${name.replace(/\W+/g, "-")}`,
        sheet("LossImp", body),
      );
      const message = left.map((note) => note.message).join("\n");

      expect(result.left).toBeGreaterThan(0);
      expect(message).toContain("!important");
      expect(message).not.toContain("would win over it");
      expect(message).not.toContain("where it does not today");
    },
  );
});

describe("a logical size and a later physical one on one node", () => {
  it("keeps the later physical size after the logical one when a rule moves", async () => {
    const { left, result, css } = await convert(
      "web-moved",
      sheet(
        "WebMoved",
        "  &__x {\n    block-size: 10rem;\n  }\n\n  & &__x {\n    height: 20rem;\n  }",
      ),
    );

    expect(left.map((note) => note.message).join("\n")).not.toContain(
      "would win over",
    );
    expect(css.indexOf("height")).toBeGreaterThan(css.indexOf("block-size"));
    expect(result.blockText).toContain("height");
  });

  it("keeps a later physical size after a logical one in one rule", async () => {
    const { result, css } = await convert(
      "web-plain",
      sheet(
        "WebPlain",
        "  &__x {\n    inline-size: 10rem;\n    width: 20rem;\n  }",
      ),
    );

    expect(css.indexOf("width: 20rem")).toBeGreaterThan(
      css.indexOf("inline-size: 10rem"),
    );
    expect(result.notes.map((note) => note.message).join("\n")).toContain(
      "keeps its order",
    );
  });
});

describe("a quoted string that holds the words", () => {
  const declaration = (prop: string, value: string) =>
    convertDeclaration({ prop, value, line: 1, file: "x" }, () => undefined);

  it("is no `!important` declaration", () => {
    const quoted = declaration("font-family", '"x !important y"');

    expect(quoted.kind === "web" ? quoted.reason : undefined).not.toContain(
      "!important has no block form",
    );
  });

  it("still refuses a declaration that is `!important`", () => {
    const flagged = declaration("opacity", "0.5 !important");

    expect(flagged.kind).toBe("web");
    expect(flagged.kind === "web" ? flagged.reason : undefined).toContain(
      "!important has no block form",
    );
  });
});
