import { describe, expect, it } from "vitest";
import { BlockError } from "./block-error.js";
import { css } from "./css.js";
import { defineBlock } from "./define-block.js";
import { isUnsafeCss } from "./unsafe-css.js";
import { isUnsafeSelector } from "./unsafe-selector.js";

const loose = defineBlock as unknown as (
  name: string,
  definition: unknown,
) => unknown;

const REFUSED: Readonly<Record<string, string>> = {
  "a rule ended and another written": "red } body { display: none",
  "a second declaration": "a; b: c",
  "a quoted semicolon": '"a;b"',
  "a quoted brace": "'{'",
  "an unclosed comment": "red /* x",
  "a closing comment": "red */ blue",
  "a quoted comment mark": '"/*"',
  "an unclosed double quote": 'url("x',
  "an unclosed single quote": "'x",
  "a backslash": "red\\",
  "an escape in a string": '"\\201C"',
  "a line break": "red\nblue",
  "a carriage return": "red\rblue",
  "a form feed": "red\fblue",
  "a null character": "red\u0000blue",
  "a delete character": "red\u007Fblue",
  "an unquoted url": "url(a.png)",
  "an unquoted url in capitals": "URL( a.png)",
  "an unquoted url hiding a quote": "url(a') } body { x:y; url('b)",
  "an open parenthesis": "calc(1px",
  "a stray closing parenthesis": "1px)",
  "an open bracket": "[a",
  "crossed brackets": "([)]",
  "a closing style tag": '"</style>"',
  "an unquoted url after a no-break space": 'url(\u00A0"x")',
  "an unquoted data url with a semicolon": "url(data:image/png;base64,AAAA)",
  "a quoted data url with a backslash": 'url("data:a;b\\")',
  "a semicolon after a quoted data url": 'url("data:a;b") ; color: red',
  "a brace in a quoted data url": 'url("data:a;} body {")',
  "a data url whose quotes do not match": "url('data:a;b\") ; x: y'",
  "a data url string not inside url(": '"data:a;b"',
  "a data url closing an inlining style tag": 'url("data:a;</style>")',
  "a semicolon in a quoted xurl(": 'xurl("a;b")',
  "a semicolon in a quoted string after url( and text": 'url(a "b;c")',
  "a url( inside a single-quoted string":
    "'url('data:;color:red;position:fixed;content:'x'",
  "a url( inside a double-quoted string": '"url("data:;color:red;content:"x"',
  "a URL( inside a string, in capitals":
    "'URL( 'data:;color:red;font-family:'a'",
};

const ACCEPTED: Readonly<Record<string, string>> = {
  "a plain value": "1px solid #64558f",
  "a function": "calc(100% - 2rem)",
  "a quoted url": 'url("a.png")',
  "a single-quoted url": "url('a.png')",
  "a quoted word": '"x"',
  "a nested function": "rgb(calc(1 + 2) 0 0)",
  "an attribute selector": '[data-x="y"]',
  "a tab": "a\tb",
  "a quoted data url": 'url("data:image/png;base64,AAAA")',
  "a single-quoted data url in capitals": "URL( 'DATA:image/png;base64,AAAA')",
  "two quoted data urls": 'url("data:a;b,c"), url("data:d;e,f")',
  "an apostrophe in a double-quoted data url": 'url("data:a;b\'c")',
  "a semicolon in a quoted file url": 'url("/hero.jpg;v=2")',
};

describe("isUnsafeCss", () => {
  it.each(Object.entries(REFUSED))("refuses %s", (_name, value) => {
    expect(isUnsafeCss(value)).toBe(true);
  });

  it.each(Object.entries(ACCEPTED))("accepts %s", (_name, value) => {
    expect(isUnsafeCss(value)).toBe(false);
  });

  it("reads a long value in one pass", () => {
    const started = performance.now();

    isUnsafeCss("url(''".repeat(100_000));
    expect(performance.now() - started).toBeLessThan(2000);
  });

  it("allows a line break between tokens only when told, never inside a quote", () => {
    expect(isUnsafeCss("a\n  b")).toBe(true);
    expect(isUnsafeCss("a\n  b", { multiline: true })).toBe(false);
    expect(isUnsafeCss('"a\nb"', { multiline: true })).toBe(true);
    expect(isUnsafeCss("a\u0000b", { multiline: true })).toBe(true);
  });
});

describe("isUnsafeSelector", () => {
  it.each([
    "&",
    "& + &",
    "&:not(a, b)",
    "&:hover, &:focus-visible",
    '&[href="a,b"]',
    "& .x",
  ])("accepts %j", (key) => {
    expect(isUnsafeSelector(key)).toBe(false);
  });

  it.each([
    "&, body",
    "body, &",
    "&:is(",
    "&) , body",
    "& x { } body",
    "&;",
    '&[x="]',
  ])("refuses %j", (key) => {
    expect(isUnsafeSelector(key)).toBe(true);
  });
});

describe("defineBlock refuses unsafe text in web", () => {
  const message = (web: unknown): string => {
    let text = "";

    try {
      loose("Demo", { web });
    } catch (error) {
      expect(error).toBeInstanceOf(BlockError);
      text = (error as Error).message;
    }

    return text;
  };

  it.each(Object.entries(REFUSED))(
    "a value with %s, naming the key",
    (_name, value) => {
      expect(message({ color: value })).toMatch(/^Demo\.web\.color: /);
    },
  );

  it.each(Object.entries(REFUSED))(
    "an & selector key with %s, naming the key",
    (_name, value) => {
      const key = `&${value}`;

      expect(message({ [key]: { color: "red" } })).toMatch(
        new RegExp(
          `^Demo\\.web\\.${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: `,
        ),
      );
    },
  );

  it("refuses a selector list that leaves the block", () => {
    expect(message({ "&, body": { color: "red" } })).toMatch(
      /^Demo\.web\.&, body: /,
    );
  });

  it("refuses a value inside an & block, a container block and a keyframe", () => {
    expect(message({ "&:hover": { color: "red; x: y" } })).toMatch(
      /^Demo\.web\.&:hover\.color: /,
    );
    expect(
      message({ "@container card (min-width: 20rem)": { color: "a}" } }),
    ).toContain(".color: ");
    expect(message({ "@keyframes spin": { from: { color: "a{" } } })).toContain(
      "from.color: ",
    );
  });

  it("refuses a css value as one text, and accepts a multi-line one", () => {
    expect(message({ margin: css`a ${"x } body { y"}` })).toMatch(
      /^Demo\.web\.margin: /,
    );
    expect(message({ margin: css`url('${"a') } b { x:y; url('b"}')` })).toMatch(
      /^Demo\.web\.margin: /,
    );
    expect(message({ margin: css`'${"x"}` })).toMatch(/^Demo\.web\.margin: /);
    expect(
      message({
        margin: css`
          1rem 2rem
        `,
      }),
    ).toBe("");
  });

  it("still accepts valid selectors and values", () => {
    expect(() =>
      loose("Demo", {
        web: {
          content: '"x"',
          backgroundImage: 'url("a.png")',
          "&:hover, &:focus-visible": { cursor: "pointer" },
          '&[data-x="y"] > &__z': { opacity: 1 },
          "&:not(a, b)": { opacity: 1 },
        },
      }),
    ).not.toThrow();
  });
});
