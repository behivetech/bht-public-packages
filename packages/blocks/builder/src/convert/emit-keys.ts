import type { Expr, Used } from "./expr.js";
import { toSource } from "./expr.js";
import { stringLiteral, templatePart } from "./literal.js";
import {
  pseudoFilled,
  type Entry,
  type NamedKeys,
  type NestedChild,
  type NthModel,
  type PseudoModel,
} from "./named-keys.js";
import type { Unless } from "./selector.js";
import type { WebExpr } from "./value-parse.js";
import { UNITLESS_PROPERTIES } from "../constants.js";

/** A property name or key as a source string literal. */
export const key = (name: string): string => stringLiteral(name);

/** The entries as one object literal. */
export const object = (entries: readonly string[]): string =>
  `{ ${entries.join(", ")} }`;

/** The `"name": value` entries of a map of universal properties. */
export const styleEntries = (
  map: ReadonlyMap<string, Expr>,
  used: Used,
): string[] =>
  [...map].map(([name, value]) => `${key(name)}: ${toSource(value, used)}`);

const webValue = (name: string, value: WebExpr, used: Used): string => {
  let text: string;
  const only =
    "parts" in value ? value.parts.filter((part) => part !== "") : [];

  if ("text" in value) {
    const number = /^-?(\d+\.?\d*|\.\d+)$/.test(value.text);

    text =
      number &&
      (Number(value.text) === 0 ||
        (UNITLESS_PROPERTIES as readonly string[]).includes(name))
        ? String(Number(value.text))
        : stringLiteral(value.text);
  } else if (only.length === 1 && only[0] && typeof only[0] !== "string") {
    text = toSource(only[0], used);
  } else {
    used.css = true;
    text = `css\`${value.parts
      .map((part) =>
        typeof part === "string"
          ? templatePart(part)
          : `\${${toSource(part, used)}}`,
      )
      .join("")}\``;
  }

  return text;
};

/** The `"name": value` entries of a map of `web` declarations. */
export const webEntries = (
  map: ReadonlyMap<string, WebExpr>,
  used: Used,
): string[] =>
  [...map].map(
    ([name, value]) => `${key(name)}: ${webValue(name, value, used)}`,
  );

/** One `"name": { ... }` entry holding the entries, or nothing when there are none. */
export const group = (name: string, entries: readonly string[]): string[] =>
  entries.length ? [`${key(name)}: ${object(entries)}`] : [];

/** The pseudo-elements of a node or a state, in the order the builder writes them, each with its style and its `web`. */
const pseudoEntries = (
  map: ReadonlyMap<string, PseudoModel>,
  used: Used,
): string[] =>
  [...map]
    .filter(([, entry]) => entry.style.size + entry.web.size > 0)
    .map(
      ([name, entry]) =>
        `${key(name)}: ${object([
          ...styleEntries(entry.style, used),
          ...group("web", webEntries(entry.web, used)),
        ])}`,
    );

const unlessSource = (unless: Unless): string[] => [
  ...(unless.states.length
    ? [`states: [${unless.states.map(key).join(", ")}]`]
    : []),
  ...(unless.variants.length
    ? [`variants: [${unless.variants.map(key).join(", ")}]`]
    : []),
];

/** A child a state or an `nth` entry restyles: its properties, and its `web`. */
const nestedChildEntries = (child: NestedChild, used: Used): string =>
  object([
    ...styleEntries(child.style, used),
    ...group("pseudo", pseudoEntries(child.pseudo, used)),
    ...group("web", webEntries(child.web, used)),
  ]);

/** Whether a restyled child has anything to write: a property, a `web` declaration or a pseudo-element. */
const childFilled = (child: NestedChild): boolean =>
  child.style.size + child.web.size + (pseudoFilled(child.pseudo) ? 1 : 0) > 0;

/** The children a state or an `nth` entry restyles, the ones with something to write. */
const nestedChildren = (
  children: ReadonlyMap<string, NestedChild>,
  used: Used,
): string[] =>
  [...children]
    .filter(([, child]) => childFilled(child))
    .map(([name, child]) => `${key(name)}: ${nestedChildEntries(child, used)}`);

/** Whether a state has anything to write: a property, a restyled child, a `web` declaration or a pseudo-element. */
const filled = (entry: Entry): boolean =>
  entry.style.size +
    entry.web.size +
    [...entry.children.values()].filter(childFilled).length +
    (pseudoFilled(entry.pseudo) ? 1 : 0) >
  0;

const entryOf = (entry: Entry, used: Used): string =>
  object([
    ...styleEntries(entry.style, used),
    ...group("children", nestedChildren(entry.children, used)),
    ...group("pseudo", pseudoEntries(entry.pseudo, used)),
    ...(entry.unless ? [`unless: ${object(unlessSource(entry.unless))}`] : []),
    ...group("web", webEntries(entry.web, used)),
  ]);

/** An `nth` entry: its properties, and the children it restyles while the node holds the position. */
const nthEntry = (entry: NthModel, used: Used): string =>
  object([
    ...styleEntries(entry.style, used),
    ...group("children", nestedChildren(entry.children, used)),
  ]);

/** The `"name": <written value>` entry of each item of a map. */
export const mapped = <V>(
  map: ReadonlyMap<string, V>,
  write: (value: V) => string,
): string[] => [...map].map(([name, value]) => `${key(name)}: ${write(value)}`);

/** The `states`, `nth` and `pseudo` of a node, or of a media entry or an at-rule block of it, in the order the builder writes them. */
export const namedKeyEntries = (holder: NamedKeys, used: Used): string[] => [
  ...group(
    "states",
    mapped(
      new Map([...holder.states].filter(([, entry]) => filled(entry))),
      (entry) => entryOf(entry, used),
    ),
  ),
  ...group(
    "nth",
    mapped(
      new Map(
        [...holder.nth].filter(
          ([, entry]) =>
            entry.style.size + nestedChildren(entry.children, used).length > 0,
        ),
      ),
      (entry) => nthEntry(entry, used),
    ),
  ),
  ...group("pseudo", pseudoEntries(holder.pseudo, used)),
];
