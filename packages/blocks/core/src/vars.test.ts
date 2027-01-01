import { afterEach, describe, expect, it, vi } from "vitest";
import { defineBlock } from "./define-block.js";
import { hook } from "./hook.js";
import { fakeToken } from "./fake-tokens.js";
import { cssUrl } from "./css-url.js";
import { isUnsafeCss } from "./unsafe-css.js";
import { resolveBlock } from "./resolve-block.js";

const banner = defineBlock("BHT__Banner", {
  vars: { image: "banner-image", imagePhone: "banner-image-phone" },
  children: {
    title: { vars: { accent: "banner-accent" } },
    plain: {},
  },
});

const loose = (name: string, definition: unknown) =>
  (defineBlock as (n: string, d: unknown) => unknown)(name, definition);

afterEach(() => vi.restoreAllMocks());

describe("vars", () => {
  it("sets the declared custom properties in the root's style, under the property each name maps to", () => {
    const { root } = resolveBlock(
      banner,
      {},
      { vars: { image: 'url("a.png")', imagePhone: 'url("b.png")' } },
    );

    expect(root.style).toEqual({
      "--banner-image": 'url("a.png")',
      "--banner-image-phone": 'url("b.png")',
    });
  });

  it("sets a child's own vars on that child only", () => {
    const { root, child } = resolveBlock(banner, {});

    expect(root.style).toBeUndefined();
    expect(child("title", { vars: { accent: "red" } }).style).toEqual({
      "--banner-accent": "red",
    });
    expect(child("plain").style).toBeUndefined();
  });

  it("skips an undefined value and sets no style when nothing is set", () => {
    expect(
      resolveBlock(banner, {}, { vars: { image: undefined } }).root.style,
    ).toBeUndefined();
    expect(resolveBlock(banner, {}).root).not.toHaveProperty("style");
  });

  it("skips a name the node does not declare, and warns in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { root, child } = resolveBlock(
      banner,
      {},
      { vars: { image: "x", other: "y" } },
    );

    expect(root.style).toEqual({ "--banner-image": "x" });
    // @ts-expect-error "plain" declares no vars: the type refuses it, and plain JavaScript is skipped
    expect(child("plain", { vars: { accent: "z" } }).style).toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });

  it("is refused in a definition unless it maps a camelCase name to a custom property name", () => {
    expect(() => loose("X", { vars: [] })).toThrow("X.vars: must be an object");
    expect(() => loose("X", { vars: { Image: "x" } })).toThrow(
      '"Image" is not a valid name',
    );
    expect(() => loose("X", { vars: { image: "--x" } })).toThrow(
      "without its dashes",
    );
    expect(() => loose("X", { vars: { image: "a;b" } })).toThrow(
      "without its dashes",
    );
    expect(() => loose("X", { vars: { image: 1 } })).toThrow(
      "without its dashes",
    );
    expect(() =>
      loose("X", { children: { a: { vars: { image: "x-y" } } } }),
    ).not.toThrow();
  });

  it("is not allowed in a variant, a state or a media entry", () => {
    expect(() =>
      loose("X", { variants: { a: { vars: { image: "x" } } } }),
    ).toThrow('"vars"');
    expect(() =>
      loose("X", { states: { hover: { vars: { image: "x" } } } }),
    ).toThrow('"vars"');
  });

  it("is refused under a variant's children, which childProps does not read", () => {
    expect(() =>
      loose("X", {
        children: { label: {} },
        variants: { on: { children: { label: { vars: { accent: "x" } } } } },
      }),
    ).toThrow(
      'X.variants.on.children.label: "vars" is not valid under a variant',
    );
  });

  it("skips a value with a ; { or }, a backslash or an unquoted url(, quoted or not, and warns", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const style = (value: string) =>
      resolveBlock(banner, {}, { vars: { image: value } }).root.style;

    expect(style("red;position:fixed")).toBeUndefined();
    expect(style("a} body{x:y")).toBeUndefined();
    expect(style("url(a') } body { x:y; url('b)")).toBeUndefined();
    expect(style('url("a;b{c}.png")')).toBeUndefined();
    expect(style('"a\\";b"')).toBeUndefined();
    expect(style('url("a.png")')).toEqual({
      "--banner-image": 'url("a.png")',
    });
    expect(warn).toHaveBeenCalledTimes(5);
  });

  it("skips a value with a raw line break, a comment or an open quote, and a value that is not a string, and never throws", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const style = (value: unknown) =>
      resolveBlock(banner, {}, { vars: { image: value as string } }).root.style;

    expect(style("'x\n;position:fixed;inset:0")).toBeUndefined();
    expect(style('"a\rb"')).toBeUndefined();
    expect(style('/*"*/;position:fixed;inset:0;--y:"')).toBeUndefined();
    expect(style("/* a */ red")).toBeUndefined();
    expect(style('"open')).toBeUndefined();
    expect(style(3)).toBeUndefined();
    expect(style(null)).toBeUndefined();
    expect(style({})).toBeUndefined();
    expect(style(cssUrl('a"\nb;c{d}'))).toBeDefined();
    expect(warn).toHaveBeenCalledTimes(8);
  });

  it("shares its name rule with hook()", () => {
    expect(() => hook("--x", fakeToken<"color">("c"))).toThrow(
      "not a valid hook name",
    );
  });
});

describe("validation in production", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is skipped, because the builder repeats every check and a production bundle carries none", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(() => loose("X", { vars: [] })).not.toThrow();
    vi.stubEnv("NODE_ENV", "development");
    expect(() => loose("X", { vars: [] })).toThrow("X.vars");
  });

  it("counts a missing `process` as production, and still throws every other error", () => {
    const saved = Object.getOwnPropertyDescriptor(globalThis, "process");

    // a browser without a bundler's replacement: the bare read is a ReferenceError
    Reflect.deleteProperty(globalThis, "process");
    try {
      expect(() => loose("X", { vars: [] })).not.toThrow();
    } finally {
      if (saved) {
        Object.defineProperty(globalThis, "process", saved);
      }
    }
    expect(() => loose("X", { vars: [] })).toThrow("X.vars");
    // a definition that breaks validation with something other than a BlockError is not swallowed
    expect(() =>
      loose("X", {
        get children(): never {
          throw new TypeError("broken getter");
        },
      }),
    ).toThrow("broken getter");
  });
});

describe("cssUrl", () => {
  it("quotes a URL and keeps a space inside the string, encoding a parenthesis", () => {
    expect(cssUrl("https://cdn.example.com/a (1).jpg")).toBe(
      'url("https://cdn.example.com/a %281%29.jpg")',
    );
  });

  it("percent-encodes a backslash, a quote, a semicolon, a brace, an asterisk and a control character", () => {
    expect(cssUrl('a"b\\c')).toBe('url("a%22b%5Cc")');
    expect(cssUrl("a;b{c}d*e")).toBe('url("a;b%7Bc%7Dd%2Ae")');
    expect(cssUrl("a\nb\rc\fd\u0000e")).toBe('url("a%0Ab%0Dc%0Cd%00e")');
  });

  it("gives a value the check accepts for every ASCII character, plain and in a data: URL", () => {
    const ascii = Array.from({ length: 128 }, (_unused, code) =>
      String.fromCharCode(code),
    );

    for (const character of ascii) {
      expect(isUnsafeCss(cssUrl(`a${character}b`))).toBe(false);
      expect(isUnsafeCss(cssUrl(`data:a;b${character}c`))).toBe(false);
    }
    expect(cssUrl("a'b")).toBe('url("a%27b")');
  });

  it("keeps a semicolon, which the check accepts in a quoted URL", () => {
    expect(cssUrl("/hero.jpg;v=2")).toBe('url("/hero.jpg;v=2")');
  });

  it("keeps the semicolon of a data: URL, which the check accepts there", () => {
    const value = cssUrl("data:image/png;base64,AAAA");

    expect(value).toBe('url("data:image/png;base64,AAAA")');
    expect(isUnsafeCss(value)).toBe(false);
    expect(
      resolveBlock(banner, {}, { vars: { image: value } }).root.style,
    ).toBeDefined();
  });

  it.each([
    'a.jpg");color:red;--y:("',
    'data:a;b");color:red;--y:("',
    "data:a;b\\c{}*()<\n",
    "data:image/svg+xml;utf8,<svg a='b'/>",
    "a/*b*/c",
    "x\\\ny\u007Fz'{}",
    "url(a') } body { x:y; url('b)",
    "\\",
  ])("gives a value a var accepts for %j", (hostile) => {
    expect(isUnsafeCss(cssUrl(hostile))).toBe(false);
    expect(
      resolveBlock(banner, {}, { vars: { image: cssUrl(hostile) } }).root.style,
    ).toBeDefined();
  });
});
