// The keys of a block's `web` that are selectors, and the conditions that repeat a named `media` key.
// Syntax only, like the other rules.

import ts from "typescript";
import {
  BREAKPOINT_QUERIES,
  LIST_VALUED_KEYS,
  PRINT,
  REDUCED_MOTION,
} from "../../../core/src/reserved-keys.ts";
import { lineOf, plainKey, type Problem } from "./syntax.ts";

/** One key of `web` that a rule reports: where it is, its text and what to do instead. */
export interface WebKey {
  readonly line: number;
  readonly key: string;
  readonly rule: "selector-key" | "media-condition-named" | "web-not-in-place";
  readonly remedy: string;
}

/** A key that starts with a selector's first character: `&`, a pseudo, a class, an id, an attribute, a combinator. */
const SELECTOR_START = /^[&:.#[*>+~|]/;

/** The at-rules whose prelude is a condition: `@media (...)` and `@container <name> (...)`. */
const CONDITIONED = /^@(media|container)\s+(.*)$/s;

const squeeze = (text: string): string =>
  text.replace(/\s+/g, "").toLowerCase();

/** Each named condition, squeezed, with the name `media` takes for it. */
const NAMED_CONDITIONS: ReadonlyMap<string, string> = new Map([
  ...Object.entries(BREAKPOINT_QUERIES).map(
    ([name, query]) => [squeeze(query), name] as const,
  ),
  [squeeze("(prefers-reduced-motion: reduce)"), REDUCED_MOTION],
  [PRINT, PRINT],
]);

/**
 * The `media` key that stands for a string at-rule key, when its condition is exactly one a named key writes
 * (`"@media (min-width: 48rem)"` is `md`, `"@container card (min-width: 64rem)"` is `card lg`); null when it is not.
 */
export const namedConditionOf = (key: string): string | null => {
  const parts = CONDITIONED.exec(key);
  let named: string | null = null;

  if (parts) {
    const rest = parts[2] ?? "";
    // a container's name comes first: `site-header (min-width: 64rem)`
    const condition =
      parts[1] === "container" ? rest.slice(rest.search(/[\s(]/)).trim() : rest;
    const found = NAMED_CONDITIONS.get(squeeze(condition));

    named = found ?? null;
  }

  return named;
};

/** The key after `&` with the arguments of its pseudo-classes and its list commas closed up: what is left has a combinator only if the key reaches another node. */
const withoutArguments = (key: string): string =>
  key
    .slice(1)
    .replace(/\((?:[^()]|\([^()]*\))*\)/g, "()")
    .replace(/,\s*/g, ",");

/** The name a `@container` key gives its container, `""` when it gives none. */
const containerName = (key: string): string => {
  const first = key.slice(10).trim().split(/\s/)[0] ?? "";

  return first.startsWith("(") ? "" : first;
};

/** Where the style of a selector key goes instead, by what the key reaches. */
export const remedyFor = (key: string): string => {
  // Linear on purpose: a repeated group whose body can match its own delimiter backtracks exponentially on a near miss.
  const own =
    /^&(?:\.[\w-]+)+$/.test(key) &&
    key
      .slice(1)
      .split(".")
      .slice(1)
      .every((name) => name.includes("--"));
  let remedy: string;

  if (key === ":root:has(&)") {
    remedy =
      "a block never sets anything on the document root: the component that owns the printed content takes a prop that turns on a variant, and the variant's own `print` media entry sets `page`";
  } else if (own) {
    remedy =
      "the node's own modifier class is a variant of that node: write it in `variants`";
  } else if (/^&{2,}/.test(key)) {
    remedy =
      "a repeated `&` raises specificity to beat another rule: give the component whose rule it beats a prop, or use its `styles` override, and write each rule once";
  } else if (key === "& + &") {
    remedy = "use `gap` on the parent, or `nth` on the repeated child";
  } else if (/__/.test(key) || /[\s>+~]/.test(withoutArguments(key))) {
    remedy =
      "write a child's styles on the child (`children`, with `childProps(\"name\")` spread on its element), an element the renderer writes becomes a child, and what another component renders gets a prop of that component, its `styles` override or a `className` from the parent's child";
  } else {
    remedy =
      'a node\'s own pseudo-element, state or position gets a named key: `pseudo` (before, after, placeholder, selection, backdrop, detailsMarker), `states` (hover, focus, focusVisible, focusWithin, focusVisibleWithin, pressed, disabled, empty, invalid, delayedOpen, open, each with an `unless` for what it must not match) or `nth` (first, last, odd, even, notFirst, notLast, lastOfMany, or a formula such as "3n+2")';
  }

  return remedy;
};

/** Whether a value is an object literal wrapped in a cast, a `satisfies` or parentheses. */
const hidesObject = (value: ts.Expression): boolean => {
  let inner = value;

  while (
    ts.isParenthesizedExpression(inner) ||
    ts.isAsExpression(inner) ||
    ts.isSatisfiesExpression(inner) ||
    ts.isTypeAssertionExpression(inner) ||
    ts.isNonNullExpression(inner)
  ) {
    inner = inner.expression;
  }

  return inner !== value && ts.isObjectLiteralExpression(inner);
};

/** Why an entry of `web` cannot be read: the one way to write it is `key: value`, an object written in place where a block goes. */
const NOT_IN_PLACE =
  "is not written in place; inside `web` write every at-rule and every block as `key: { ... }` with a plain key, never a getter, a method, a shorthand, a variable, a call or a `as const` or `satisfies` object, so `block lint` can read every key it holds";

/**
 * Every key of `web`, at any depth, that is a selector, every at-rule key whose condition a named `media` key
 * already writes, and every entry of `web` the lint cannot read (a getter, a method, a shorthand, or a value that
 * must be an object and is not one written in place): it fails closed, so a selector cannot hide behind a variable
 * or a cast. `web` is found by name wherever it stands: the root, a child, a variant, a state, an `nth` or `media`
 * entry. Spreads and computed keys are reported by the definition rule.
 */
export const webKeysOf = (definition: ts.ObjectLiteralExpression): WebKey[] => {
  const found: WebKey[] = [];
  const unreadable = (node: ts.Node, key: string): void => {
    found.push({
      line: lineOf(node),
      key,
      rule: "web-not-in-place",
      remedy: NOT_IN_PLACE,
    });
  };

  const visit = (object: ts.ObjectLiteralExpression, inWeb: boolean): void => {
    for (const property of object.properties) {
      if (ts.isSpreadAssignment(property)) continue;
      const key = plainKey(property.name);

      if (key === null) continue;
      if (!ts.isPropertyAssignment(property)) {
        // a getter, a method or a shorthand holds code or a name, not a key and a value the lint reads
        if (inWeb || key === "web") unreadable(property, key);
        continue;
      }
      if (inWeb && SELECTOR_START.test(key)) {
        found.push({
          line: lineOf(property),
          key,
          rule: "selector-key",
          remedy: remedyFor(key),
        });
      }
      const named = inWeb ? namedConditionOf(key) : null;

      if (named !== null) {
        found.push({
          line: lineOf(property),
          key,
          rule: "media-condition-named",
          remedy: key.startsWith("@container")
            ? `name the breakpoint in place of its condition: \`@container ${containerName(key)}${containerName(key) ? " " : ""}${named}\``
            : `use the \`media\` key \`${named}\` of the same node`,
        });
      }
      const holdsBlock =
        key === "web" ||
        (inWeb && (key.startsWith("@") || SELECTOR_START.test(key)));

      if (ts.isObjectLiteralExpression(property.initializer)) {
        visit(property.initializer, inWeb || key === "web");
      } else if (
        !inWeb &&
        LIST_VALUED_KEYS.includes(key) &&
        ts.isArrayLiteralExpression(property.initializer)
      ) {
        // `inside`: a list of entries, each a node of its own with a `web`
        for (const entry of property.initializer.elements) {
          if (ts.isObjectLiteralExpression(entry)) visit(entry, false);
        }
      } else if (holdsBlock || hidesObject(property.initializer)) {
        unreadable(property, key);
      }
    }
  };

  visit(definition, false);

  return found;
};

/** A `reachingSelectors` entry: why the file may keep selector keys, and how many it has today. */
export interface ReachingEntry {
  readonly reason: string;
  readonly keys: number;
}

/**
 * What the keys of one block file break. A file may keep selector keys only when it is listed in `reachingSelectors`
 * (`path`, from the workspace root), with the number it has today: more fail (`selector-key`, naming the count),
 * fewer are a stale entry to lower or, at none, to remove, so the list only ever shrinks. A condition that a named
 * `media` key writes, and an entry of `web` the lint cannot read, fail whether the file is listed or not.
 */
export const selectorProblems = (
  keys: readonly WebKey[],
  path: string,
  reaching: Readonly<Record<string, ReachingEntry>>,
): Problem[] => {
  const entry = Object.hasOwn(reaching, path) ? reaching[path] : undefined;
  const selectors = keys.filter((key) => key.rule === "selector-key");
  const problems: Problem[] = keys
    .filter((key) => key.rule !== "selector-key")
    .map((key) => ({
      line: key.line,
      rule: key.rule,
      message:
        key.rule === "media-condition-named"
          ? `"${key.key}" repeats a condition a named key writes; ${key.remedy}`
          : `"${key.key}" ${key.remedy}`,
    }));
  const message = (key: WebKey): string =>
    `"${key.key}" is a selector key; a block's \`web\` holds declarations and at-rules, no selector, so ${key.remedy}`;

  if (entry === undefined) {
    problems.push(
      ...selectors.map((key) => ({
        line: key.line,
        rule: key.rule,
        message: `${message(key)}. Only a file listed in the \`reachingSelectors\` setting of \`blocks.lint\` keeps selector keys`,
      })),
    );
  } else if (selectors.length > entry.keys) {
    const first = selectors[entry.keys];

    problems.push({
      line: first?.line ?? 1,
      rule: "selector-key",
      message: `${path} has ${selectors.length} selector keys and its \`reachingSelectors\` entry records ${entry.keys}`,
    });
  } else if (selectors.length < entry.keys) {
    problems.push({
      line: 1,
      rule: "stale-reaching-selectors",
      message:
        selectors.length === 0
          ? `${path} is listed in the \`reachingSelectors\` setting of \`blocks.lint\` but has no selector key; remove the entry`
          : `${path} has ${selectors.length} selector keys and its \`reachingSelectors\` entry records ${entry.keys}; lower \`keys\` to ${selectors.length}`,
    });
  }

  return problems;
};
