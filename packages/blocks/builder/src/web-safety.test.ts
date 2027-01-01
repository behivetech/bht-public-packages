import { css } from "@behivetech/blocks.core";
import { describe, expect, it } from "vitest";
import { BuildError } from "./build-error.js";
import { compileBlock } from "./rules.js";

const compile = (definition: unknown) =>
  compileBlock("BHT__Demo", definition as never, "demo.block.ts");

const messageOf = (definition: unknown): string => {
  let text = "";

  try {
    compile(definition);
  } catch (error) {
    expect(error).toBeInstanceOf(BuildError);
    text = (error as Error).message;
  }

  return text;
};

const VALUES = [
  "red } body { display: none",
  "a; b: c",
  "red /* x",
  'url("x',
  "red\\",
  "url(a') } body { x:y; url('b)",
  '"a;b"',
  "red\nblue",
  "red\u0000blue",
  "url(data:image/png;base64,AAAA)",
  'url("data:a;b") ; color: red',
  "'url('data:;color:red;content:'x'",
];

describe("the builder refuses unsafe text in web", () => {
  it.each(VALUES)("a value %j, naming the key", (value) => {
    expect(messageOf({ web: { color: value } })).toContain("web.color");
  });

  it.each(VALUES)("an & selector key %j, naming the key", (value) => {
    expect(messageOf({ web: { [`&${value}`]: { color: "red" } } })).toContain(
      "cannot be a selector of the block",
    );
  });

  it.each(VALUES)(
    "a value %j inside a media entry and a container block",
    (value) => {
      expect(
        messageOf({ media: { md: { web: { "&:hover": { color: value } } } } }),
      ).toContain("color");
      expect(
        messageOf({
          web: { "@container card (min-width: 20rem)": { color: value } },
        }),
      ).toContain("color");
      expect(
        messageOf({
          web: {
            "@container card (min-width: 20rem)": {
              [`&${value}`]: { color: "red" },
            },
          },
        }),
      ).toContain("cannot be a selector of the block");
    },
  );

  it("refuses a selector list that leaves the block, and a css value that closes a quote", () => {
    expect(messageOf({ web: { "&, body": { color: "red" } } })).toContain(
      "web.&, body",
    );
    expect(messageOf({ web: { margin: css`'${"x"}` } })).toContain(
      "web.margin",
    );
    expect(
      messageOf({ web: { margin: css`url('${"a') } b { x:y; url('b"}')` } }),
    ).toContain("web.margin");
  });

  it("still writes quoted text and valid selectors", () => {
    const rules = compile({
      web: {
        content: '"ab"',
        "&:hover, &:focus-visible": { cursor: "pointer" },
      },
    }).rules;

    expect(rules.map((rule) => rule.selector)).toEqual([
      ".BHT__Demo",
      ".BHT__Demo:hover, .BHT__Demo:focus-visible",
    ]);
    expect(rules[0]?.declarations).toEqual(['content: "ab"']);
  });

  it("writes the semicolon of a quoted URL", () => {
    const image = 'url("data:image/png;base64,AAAA")';
    const rules = compile({ web: { backgroundImage: image } }).rules;

    expect(rules[0]?.declarations).toEqual([`background-image: ${image}`]);
  });
});
