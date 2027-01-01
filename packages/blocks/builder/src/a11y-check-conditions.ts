import type { Condition, NodeFacts } from "./a11y-facts.js";
import { targetFindings } from "./a11y-check-target.js";
import { webFocusVisible } from "./a11y-check-focus.js";
import type { Finding } from "./a11y-finding.js";
import { isInteractive } from "./a11y-interactive.js";
import { isNode } from "./native-pieces.js";
import type { Node } from "./partition.js";

/*
 * The focus ring and the target size under a condition (contract 984, section 5): a `media` entry or an `@media` /
 * `@container` block of `web` restyles the node when its condition holds, so the checks run once more with its
 * keys merged over the base, as a variant's are. Only what the condition takes away is reported (a ring or a hit
 * area the base has and the condition removes, or a target it shrinks), since what the base lacks the base's own
 * finding already names. `print` and forced colors are left out: a printed page has no focus, and forced colors
 * restyle the ring on purpose.
 */

/** The keys of an entry that are not style properties of the node. */
const NOT_STYLE = [
  "web",
  "native",
  "states",
  "pseudo",
  "nth",
  "children",
  "variants",
  "media",
  "inside",
  "unless",
  "a11y",
  "vars",
];

/** `over` merged into `base` through plain objects, `over` winning a property. */
const deep = (base: unknown, over: unknown): unknown =>
  isNode(base) && isNode(over)
    ? Object.fromEntries(
        [...new Set([...Object.keys(base), ...Object.keys(over)])].map(
          (key) => [key, key in over ? deep(base[key], over[key]) : base[key]],
        ),
      )
    : over;

/** The declarations of an entry: its style keys and its `web` declarations (no selector, no named key). */
const declarationsOf = (entry: Node): Node =>
  Object.fromEntries(
    [
      ...Object.entries(entry),
      ...Object.entries(isNode(entry.web) ? (entry.web as Node) : {}),
    ].filter(
      ([key, value]) =>
        !NOT_STYLE.includes(key) &&
        !key.startsWith("&") &&
        !key.startsWith("@") &&
        !isNode(value),
    ),
  );

/** The `&` selector blocks of an entry, whether it writes them beside its declarations or in its `web`. */
const blocksOf = (entry: Node): Node =>
  Object.fromEntries(
    [
      ...Object.entries(entry),
      ...Object.entries(isNode(entry.web) ? (entry.web as Node) : {}),
    ].filter(([key]) => key.startsWith("&")),
  );

/** The node as it is while one condition holds: the condition's keys merged over the node's. */
const under = (node: NodeFacts, { entry }: Condition): NodeFacts => ({
  ...node,
  style: { ...node.style, ...declarationsOf(entry) },
  web: deep(node.web, blocksOf(entry)) as Node,
  states: deep(node.states, entry.states ?? {}) as Node,
  pseudo: deep(node.pseudo, entry.pseudo ?? {}) as Node,
  conditions: [],
});

/**
 * What the conditions of an interactive node take away on the web: its visible focus style, and its target size.
 *
 * @param path The node's key path.
 * @param node The node, with the conditions that restyle it.
 * @param webComponent Whether the web renders the node as another component, which draws its own focus ring and
 * sizes its own target: then nothing is asked of the block.
 */
export const conditionFindings = (
  path: string,
  node: NodeFacts,
  webComponent: boolean,
): Finding[] => {
  const asked = isInteractive(node.a11y.role) && !webComponent;
  const known = new Set(
    targetFindings(path, node, false, false).map(({ message }) => message),
  );

  return asked
    ? node.conditions.flatMap((condition) => {
        const held = under(node, condition);
        const ring =
          webFocusVisible(node) && !webFocusVisible(held)
            ? [
                {
                  id: "a11y/focus-visible",
                  level: "error" as const,
                  path,
                  message: `the ${String(node.a11y.role)} loses its visible focus style under ${condition.name}: the condition removes the outline of 2 px or more the focusVisible state draws, or the pseudo-element it is drawn on`,
                },
              ]
            : [];
        const size = targetFindings(path, held, false, false)
          .filter(
            ({ id, message }) =>
              id === "a11y/target-size-web" && !known.has(message),
          )
          .map((finding) => ({
            ...finding,
            message: `${finding.message} under ${condition.name}`,
          }));

        return [...ring, ...size];
      })
    : [];
};
