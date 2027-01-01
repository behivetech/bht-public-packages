import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postcss, { type AtRule, type ChildNode, type Rule } from "postcss";
import { compile } from "sass";
import { appLoadPaths } from "../blocks-config.js";
import type { Declaration } from "./declaration.js";

/** One rule of the compiled stylesheet, with where it was written. */
export interface SourceRule {
  readonly selectors: readonly string[];
  readonly declarations: readonly Declaration[];
  /** The condition of the `@media` block it sits in. */
  readonly media?: string;
  /** The prelude of the `@container` block it sits in (`site-header (min-width: 64rem)`). */
  readonly container?: string;
  readonly line: number;
  readonly file: string;
}

export interface SourceKeyframes {
  readonly name: string;
  readonly frames: ReadonlyArray<{
    readonly key: string;
    readonly declarations: readonly Declaration[];
  }>;
  readonly line: number;
  readonly file: string;
}

/** An `@page` block: the page name, its declarations, and its margin boxes (`@top-left`) with theirs. */
export interface SourcePage {
  readonly name: string;
  readonly declarations: readonly Declaration[];
  readonly boxes: ReadonlyArray<{
    readonly name: string;
    readonly declarations: readonly Declaration[];
  }>;
  readonly line: number;
  readonly file: string;
}

/** A block of the stylesheet the converter does not read (`@supports`, `@font-face`), with where it is. */
export interface SourceSkip {
  readonly what: string;
  /** The rules inside it: they stay in the stylesheet, and a rule moved into the block must still win over them. */
  readonly rules: readonly SourceRule[];
  /** How many rules of the stylesheet came before it. */
  readonly after: number;
  readonly line: number;
  readonly file: string;
}

export interface Stylesheet {
  readonly rules: readonly SourceRule[];
  readonly keyframes: readonly SourceKeyframes[];
  readonly pages: readonly SourcePage[];
  readonly skipped: readonly SourceSkip[];
}

interface Origin {
  readonly line: number;
  readonly file: string;
}

const toPath = (url: string): string =>
  url.startsWith("file:") ? fileURLToPath(url) : url;

/** Where a node of the compiled CSS was written in the SCSS, through the Sass source map. */
const originOf = (
  node: ChildNode | postcss.Declaration,
  fallback: string,
): Origin => {
  const start = node.source?.start;
  const origin =
    start && node.source?.input
      ? node.source.input.origin(start.line, start.column)
      : false;
  let found: Origin = { line: start?.line ?? 0, file: fallback };

  if (origin && typeof origin.line === "number") {
    found = {
      line: origin.line,
      file: toPath(origin.url ?? origin.file ?? fallback),
    };
  }

  return found;
};

const declarationsOf = (
  rule: Rule | AtRule,
  fallback: string,
): Declaration[] => {
  const found: Declaration[] = [];

  rule.each((child) => {
    if (child.type === "decl") {
      found.push({
        prop: child.prop,
        value: `${child.value}${child.important ? " !important" : ""}`,
        ...originOf(child, fallback),
      });
    }
  });

  return found;
};

const GLOBAL_OPEN = ":global(";

/** The index just after the parenthesis that closes the one opened before `from`, nested ones counted. */
const closingOf = (text: string, from: number): number => {
  let depth = 1;
  let cursor = from;

  while (cursor < text.length && depth > 0) {
    if (text[cursor] === "(") {
      depth += 1;
    } else if (text[cursor] === ")") {
      depth -= 1;
    }
    cursor += 1;
  }

  return cursor;
};

/**
 * Takes the CSS-modules `:global(x)` wrapper off a selector, as the registry build does: the class inside
 * keeps its name and the shipped CSS has no `:global`, which a browser would not read.
 *
 * @param text A selector or a stylesheet.
 */
export const withoutGlobal = (text: string): string => {
  const start = text.indexOf(GLOBAL_OPEN);
  let result = text;

  if (start !== -1) {
    const inner = start + GLOBAL_OPEN.length;
    const end = closingOf(text, inner);

    // the closing parenthesis is dropped with the wrapper; a nested `:global(` goes through the same way
    result = `${text.slice(0, start)}${withoutGlobal(text.slice(inner, end - 1))}${withoutGlobal(text.slice(end))}`;
  }

  return result;
};

/**
 * Compiles a stylesheet with Sass and reads its rules, each with the SCSS line it was written on (through the
 * source map). Sass expands the mixins, loops and variables, so what is read is what the browser gets.
 *
 * @param path The `.module.scss` file.
 * @param root The repo root: `node_modules` under it is a load path for `@use "pkg/..."`. The app's own
 * `node_modules` and its `"blocks"."sassLoadPaths"` come after, as the app's Sass resolves them.
 */
export const readStylesheet = (path: string, root: string): Stylesheet => {
  const compiled = compile(path, {
    sourceMap: true,
    loadPaths: [
      join(dirname(path), "node_modules"),
      join(root, "node_modules"),
      dirname(path),
      ...appLoadPaths(path),
    ],
    quietDeps: true,
  });
  const css = postcss.parse(compiled.css, {
    from: path,
    map: { prev: compiled.sourceMap, inline: false },
  });
  const rules: SourceRule[] = [];
  const keyframes: SourceKeyframes[] = [];
  const pages: SourcePage[] = [];
  const skipped: SourceSkip[] = [];

  const readRule = (
    rule: Rule,
    query: { media?: string; container?: string } = {},
    at?: Origin,
  ): void => {
    rules.push({
      selectors: rule.selectors.map(withoutGlobal),
      declarations: declarationsOf(rule, path),
      ...query,
      // a rule inside @media is reported at the @media: its own selector maps to the rule the query was written in
      ...(at ?? originOf(rule, path)),
    });
  };
  const skip = (at: AtRule | ChildNode, what: string): void => {
    const inside: SourceRule[] = [];

    if (at.type === "atrule") {
      at.walkRules((rule) => {
        inside.push({
          selectors: rule.selectors.map(withoutGlobal),
          declarations: declarationsOf(rule, path),
          ...originOf(rule, path),
        });
      });
    }
    skipped.push({
      what,
      rules: inside,
      after: rules.length,
      ...originOf(at, path),
    });
  };
  const readAt = (at: AtRule): void => {
    if (at.name === "media" || at.name === "container") {
      at.each((child) => {
        if (child.type === "rule") {
          const params = at.params.replace(/\s+/g, " ").trim();

          readRule(
            child,
            at.name === "media" ? { media: params } : { container: params },
            originOf(at, path),
          );
        } else if (child.type !== "comment") {
          skip(child, `@${at.name} ${at.params}`);
        }
      });
    } else if (at.name === "page") {
      pages.push({
        name: at.params.trim(),
        declarations: declarationsOf(at, path),
        boxes: (at.nodes ?? []).flatMap((box) =>
          box.type === "atrule"
            ? [
                {
                  name: `@${box.name}`,
                  declarations: declarationsOf(box, path),
                },
              ]
            : [],
        ),
        ...originOf(at, path),
      });
    } else if (at.name === "keyframes") {
      keyframes.push({
        name: at.params,
        frames: (at.nodes ?? []).flatMap((frame) =>
          frame.type === "rule"
            ? [
                {
                  key: frame.selector,
                  declarations: declarationsOf(frame, path),
                },
              ]
            : [],
        ),
        ...originOf(at, path),
      });
    } else if (at.name !== "charset") {
      // Sass writes @charset itself when the output holds non-ASCII text; it is not in the source
      skip(at, `@${at.name} ${at.params}`.trim());
    }
  };

  css.each((node) => {
    if (node.type === "rule") {
      readRule(node);
    } else if (node.type === "atrule") {
      readAt(node);
    }
  });

  return { rules, keyframes, pages, skipped };
};

/** The lines of a stylesheet that use what Sass expands (`@include`, `@each`, `@for`, `@while`): worth knowing the CSS was not written by hand. */
export const expansions = (
  path: string,
): Array<{ line: number; what: string }> =>
  readFileSync(path, "utf8")
    .split("\n")
    .flatMap((text, index) => {
      const found = /^\s*@(include|each|for|while)\b([^{;]*)/.exec(text);

      return found
        ? [
            {
              line: index + 1,
              what: `@${found[1]}${found[2]?.trimEnd() ?? ""}`,
            },
          ]
        : [];
    });
