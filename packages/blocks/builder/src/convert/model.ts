import { toKebab } from "@behivetech/blocks.core/build";
import type { Declaration } from "./declaration.js";
import type { Expr } from "./expr.js";
import { ensure } from "./named-keys.js";
import { newNamed, pseudoFilled, type NamedKeys } from "./named-keys.js";
import type { Target } from "./selector.js";
import type { WebExpr } from "./value-parse.js";
import { BOX_SIDES } from "../constants.js";

/**
 * What one media entry, `@container` block or `@media (<condition>)` block of a node holds: the declarations of `web`
 * (the node's own under the condition), and the named keys the node has under it, which write the selector of the
 * node's own key inside the condition.
 */
export interface WebSlot extends NamedKeys {
  readonly decls: Map<string, WebExpr>;
}

/** A media entry or an at-rule block with nothing in it yet. */
export const newWebSlot = (): WebSlot => ({
  decls: new Map(),
  ...newNamed(),
});

/** Whether a media entry or an at-rule block holds anything to write. */
export const slotFilled = (slot: WebSlot): boolean =>
  slot.decls.size +
    slot.nth.size +
    slot.states.size +
    (pseudoFilled(slot.pseudo) ? 1 : 0) >
  0;

/** One node of the definition being built: the root, a child, a modifier, a child under a modifier. */
export interface NodeModel extends NamedKeys {
  readonly style: Map<string, Expr>;
  readonly web: Map<string, WebExpr>;
  readonly media: Map<string, Map<string, Expr>>;
  /** The `web` of each media entry (#578, #580), by media key: what the universal subset cannot say there. */
  readonly mediaWeb: Map<string, WebSlot>;
  /** The `@container` blocks of the node's `web` (#580), by prelude (`site-header (min-width: 64rem)`). */
  readonly containers: Map<string, WebSlot>;
  /** The `@media (<condition>)` blocks of the node's `web` (#866), by condition: a query that is not one of the media keys. */
  readonly webMedia: Map<string, WebSlot>;
}

/** An `@page` block of the root's `web` (#580): its declarations and its margin boxes. */
export interface PageModel {
  readonly decls: Map<string, WebExpr>;
  readonly boxes: Map<string, Map<string, WebExpr>>;
}

export interface BlockModel {
  readonly root: NodeModel;
  readonly children: Map<string, NodeModel>;
  readonly variants: Map<
    string,
    { readonly node: NodeModel; readonly children: Map<string, NodeModel> }
  >;
  readonly keyframes: Map<
    string,
    ReadonlyArray<readonly [string, ReadonlyMap<string, WebExpr>]>
  >;
  readonly pages: Map<string, PageModel>;
}

export const newNode = (): NodeModel => ({
  style: new Map(),
  web: new Map(),
  ...newNamed(),
  media: new Map(),
  mediaWeb: new Map(),
  containers: new Map(),
  webMedia: new Map(),
});

export const newModel = (): BlockModel => ({
  root: newNode(),
  children: new Map(),
  variants: new Map(),
  keyframes: new Map(),
  pages: new Map(),
});

/** The node a target names, made when it is first seen: a child is declared by the first rule that styles it. */
export const nodeOf = (model: BlockModel, target: Target): NodeModel => {
  let node: NodeModel;

  if (target.scope === "root") {
    node = model.root;
  } else if (target.scope === "child") {
    node = ensure(model.children, target.child, newNode);
  } else {
    const variant = ensure(model.variants, target.variant, () => ({
      node: newNode(),
      children: new Map<string, NodeModel>(),
    }));

    node =
      target.scope === "variant"
        ? variant.node
        : ensure(variant.children, target.child, newNode);
  }
  if (target.scope === "variantChild") {
    ensure(model.children, target.child, newNode);
  }

  return node;
};

/** What happened to a declaration that a note should say. */
export interface Outcome {
  readonly declaration: Declaration;
  /** Set when a property the block can say went to `web`: why. */
  readonly reason?: string;
}

/**
 * Whether a value is marked `!important` at its end: a declaration's text, or a written value (a universal
 * expression or a `web` text), read through its JSON, whose closing quotes and brackets follow the flag. A quoted
 * string that only contains the words (`content: "x !important y"`) is not marked.
 */
export const isImportant = (value: unknown): boolean =>
  typeof value === "string"
    ? /!\s*important\s*$/i.test(value)
    : /!\s*important["\]}\s]*$/i.test(JSON.stringify(value ?? ""));

/** Writes `value` under `key` in `into`, taking the same property out of `other` so the later declaration still wins. */
export const put = <A, B>(
  into: Map<string, A>,
  other: Map<string, B>,
  key: string,
  value: A,
): void => {
  // an `!important` value keeps winning over a later one without it, as in the stylesheet
  if (!isImportant(into.get(key)) || isImportant(value)) {
    other.delete(key);
    // delete first: a re-set moves after what was written in between, as the cascade reads it
    into.delete(key);
    into.set(key, value);
  }
};

/** `border-top-color` and `border` are one family: a shorthand written after a longhand resets it, so their order must stay. */
export const family = (property: string): string => {
  const kebab = toKebab(property).replace(/^-/, "");

  return /^border(-\w+)*-radius$/.test(kebab)
    ? "radius"
    : (kebab.split("-")[0] ?? kebab);
};

const LOGICAL_SIDES = [
  "inset-block-start",
  "inset-block-end",
  "inset-inline-start",
  "inset-inline-end",
];
const INSET = [...BOX_SIDES, "inset-block", "inset-inline", ...LOGICAL_SIDES];

/**
 * Shorthands and the longhands of them whose names do not start with the shorthand's first word, so `family` does
 * not see them as one family: `gap` resets `row-gap`, `inset` resets `top`. Looked up in both directions.
 */
const LONGHANDS: Readonly<Record<string, readonly string[]>> = {
  gap: ["row-gap", "column-gap", "grid-gap", "grid-row-gap", "grid-column-gap"],
  "grid-gap": ["row-gap", "column-gap", "grid-row-gap", "grid-column-gap"],
  inset: INSET,
  "inset-block": ["top", "bottom", "inset-block-start", "inset-block-end"],
  "inset-inline": ["left", "right", "inset-inline-start", "inset-inline-end"],
  top: [...LOGICAL_SIDES, "inset-block", "inset-inline"],
  right: [...LOGICAL_SIDES, "inset-block", "inset-inline"],
  bottom: [...LOGICAL_SIDES, "inset-block", "inset-inline"],
  left: [...LOGICAL_SIDES, "inset-block", "inset-inline"],
  "place-items": ["align-items", "justify-items"],
  "place-content": ["align-content", "justify-content"],
  "place-self": ["align-self", "justify-self"],
  columns: ["column-count", "column-width"],
  font: ["line-height"],
};

/** Whether one of two properties is a shorthand that sets the other, though they share no first word. */
export const linked = (a: string, b: string): boolean => {
  const [one, other] = [
    toKebab(a).replace(/^-/, ""),
    toKebab(b).replace(/^-/, ""),
  ];

  return (
    (LONGHANDS[one]?.includes(other) ?? false) ||
    (LONGHANDS[other]?.includes(one) ?? false)
  );
};
