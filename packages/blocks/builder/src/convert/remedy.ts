import { escape } from "./escape.js";

/** What a selector the block has no named key for asks of the node, and where the contract puts it (contract 984, sections 1 and 4). */
const REMEDIES: ReadonlyArray<
  readonly [(rest: string, root: string) => boolean, string]
> = [
  [
    (rest, root) => new RegExp(`^(?:\\.${escape(root)})+$`).test(rest),
    "it repeats the root class to raise its specificity over another rule: give the component whose rule it beats a prop, or use its `styles` override, and write each rule once",
  ],
  [
    (rest, root) => new RegExp(`^\\.${escape(root)}--`).test(rest),
    "it names another modifier class of the node: two modifiers on one node are one variant, written for the combination (`variants`)",
  ],
  [
    (rest) => /^\s*[>+~]/.test(rest),
    "it reaches a sibling or a direct child by position: use `gap` on the parent, `nth` on the repeated child, or a child of the block",
  ],
  [
    (rest, root) => new RegExp(`^ \\.${escape(root)}__`).test(rest),
    'it reaches a node of the block from another node: write its styles on that child (`children`, with `childProps("name")` spread on its element)',
  ],
  [
    (rest) => /^ (?:\*|[a-z][a-z0-9-]*)(?![\w-])/.test(rest),
    'it styles an element the renderer writes: make it a child of the block (`children`, with `childProps("name")` spread on the element)',
  ],
  [
    (rest) => /^ \./.test(rest),
    "it styles a node another component renders: give that component a prop, use its `styles` override, or pass it a `className` from the parent's child",
  ],
  [
    (rest) => /^\[/.test(rest),
    "it names an attribute of the node: use a named state (`invalid`, `delayedOpen`, `open`) or a variant",
  ],
];

const FALLBACK =
  "it names a node by a selector the block has no named key for: use a child, a variant or a prop of the owning component, or a named key (`pseudo`, `states`, `nth`)";

/**
 * Where the styles of a selector the converter cannot write go by hand: the first of the contract's forms the
 * selector after the node's own (`rest`) matches.
 *
 * @param rest The selector after the node's own, as written (` a`, `::-moz-x`, ` + .Root`).
 * @param root The block's root class name.
 */
export const remedyOf = (rest: string, root: string): string =>
  REMEDIES.find(([matches]) => matches(rest, root))?.[1] ?? FALLBACK;
