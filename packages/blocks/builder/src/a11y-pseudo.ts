import type { NodeFacts } from "./a11y-facts.js";
import { isNode } from "./native-pieces.js";
import type { Node } from "./partition.js";

/*
 * The one rule the focus ring check and the target size check share for a pseudo-element: it counts only when the
 * browser draws it. Only `::before` and `::after` can draw a box around or over a control (`::selection`,
 * `::placeholder`, `::backdrop` and the details marker never do), and one draws only with a `content` other than
 * `none` or `normal`, a `display` other than `none` and a `visibility` other than `hidden`. Without `content` the pseudo-element is not generated, so
 * a ring or a hit area written on it shows nothing.
 */

/** The pseudo-elements that can draw a box. */
export const BOX_PSEUDOS = ["before", "after"] as const;

/** The `content` values that generate no box. */
const NO_CONTENT = ["none", "normal"];

/** A pseudo entry flattened with its own `web` declarations (a later `web` key wins). */
export const flatOf = (entry: unknown): Node =>
  isNode(entry)
    ? { ...entry, ...(isNode(entry.web) ? (entry.web as Node) : {}) }
    : {};

const textOf = (value: unknown): string =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

/**
 * Whether a flattened pseudo-element generates a box: its `content` is set to something other than `none` or
 * `normal`, and its `display` is not `none` and its `visibility` not `hidden`.
 */
export const generatesBox = (box: Node): boolean => {
  const content = textOf(box.content);

  return (
    content !== "" &&
    !NO_CONTENT.includes(content) &&
    textOf(box.display) !== "none" &&
    textOf(box.visibility) !== "hidden"
  );
};

/**
 * What a node writes for one pseudo-element, whichever way it writes it: the `&::before` / `&::after` block of its
 * `web`, its named `pseudo.<name>` entry (merged across layers) and any `extra` entries (the state's own), the
 * later winning a property.
 */
export const boxOf = (
  node: NodeFacts,
  name: (typeof BOX_PSEUDOS)[number],
  ...extra: readonly Node[]
): Node =>
  Object.assign(
    {},
    flatOf(node.web[`&::${name}`]),
    flatOf(node.pseudo[name]),
    ...extra,
  );
