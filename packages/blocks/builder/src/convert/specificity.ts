const FUNCTIONAL = /:(not|is|has|where)\(([^()]*)\)/;

const A = 1_000_000;
/** One class (or attribute, or pseudo-class), in the units of `specificity`. */
export const CLASS = 1_000;
const B = CLASS;

/**
 * The specificity of a selector as one number (ids, then classes, attributes and pseudo-classes, then elements
 * and pseudo-elements). `:not()`, `:is()` and `:has()` count their most specific argument, `:where()` nothing.
 */
export const specificity = (selector: string): number => {
  let text = selector.replace(/"[^"]*"|'[^']*'/g, "");
  let total = 0;

  for (
    let found = FUNCTIONAL.exec(text);
    found;
    found = FUNCTIONAL.exec(text)
  ) {
    const inner = (found[2] ?? "").split(",").map((part) => specificity(part));

    total += found[1] === "where" ? 0 : Math.max(0, ...inner);
    text = text.replace(FUNCTIONAL, " ");
  }
  const count = (pattern: RegExp): number => text.match(pattern)?.length ?? 0;
  const pseudoElements = count(
    /::[\w-]+|:(?:before|after|first-line|first-letter)\b/g,
  );
  const pseudoClasses = count(
    /(?<!:):(?!before\b|after\b|first-line\b|first-letter\b)[\w-]+(?:\([^)]*\))?/g,
  );

  total += count(/#[\w-]+/g) * A;
  total += (count(/\.[\w-]+/g) + count(/\[[^\]]*\]/g) + pseudoClasses) * B;
  total += count(/(?:^|[\s>+~(])[a-zA-Z][\w-]*/g) + pseudoElements;

  return total;
};

/**
 * The element a selector styles, with its pseudo-element: the last compound (after the last combinator), its
 * child name (`<root>__name`) when it has one, else `root` for a class and the tag for an element. Rules with one subject can
 * meet on one element.
 */
export const subjectOf = (selector: string, root: string): string => {
  const plain = selector.replace(/\([^()]*\)/g, "");
  const last = plain.split(/\s*[>+~]\s*|\s+/).pop() ?? plain;
  const child = new RegExp(
    `\\.${root.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}__([\\w-]+)`,
  ).exec(last)?.[1];
  const pseudo = last.match(/::[\w-]+|:(?:before|after)\b/)?.[0] ?? "";
  const element = child
    ? `child:${child}`
    : last.startsWith(".")
      ? "root"
      : last.replace(/[:.[].*$/, "");

  return `${element}${pseudo}`;
};
