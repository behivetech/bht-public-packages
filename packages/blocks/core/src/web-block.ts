import { BlockError } from "./block-error.js";
import type { AnyBlock } from "./types.js";

/** The names a node maps to custom properties: `{ image: "hero-image" }` is written as `--hero-image`. */
export type WebVars = Readonly<Record<string, string>>;

/** The fixed accessibility of a node, as the definition wrote it. */
export type WebA11y = Readonly<Record<string, unknown>>;

/** A node of the structure: what the web `resolveBlock` reads of it, and nothing else. */
export interface WebNode {
  /** The fixed `a11y` of the node (contract 7.1). */
  readonly a11y?: WebA11y;
  /** The run-time custom properties the node declares (root and child only). */
  readonly vars?: WebVars;
  /** The node's children (the root) or its copies of children (a variant). */
  readonly children?: Readonly<Record<string, WebNode>>;
  /** The root's variants: the names, and each one's own `a11y` and child copies. */
  readonly variants?: Readonly<Record<string, WebNode>>;
}

/**
 * A block without its styles, for a web bundle: its child and variant names, the accessibility each node
 * declares and its `vars` names. The generated `<name>.block.web.ts` writes one; it never holds a style
 * value, a token or a hatch, because `<name>.block.css` already carries every style.
 */
export type WebStructure = WebNode;

/** What the generated `<name>.block.web.ts` hands `createWebBlock`. */
export interface WebPayload {
  /** The block without its styles. */
  readonly structure: WebStructure;
}

/**
 * Makes the block a generated `<name>.block.web.ts` exports. It has the same type as the source block
 * (`typeof source`), so a renderer and `useBlock` are typed alike whichever module they import, and its
 * `definition` is the structure the web `resolveBlock` reads: the same class names, attributes and run-time
 * custom properties as the block `defineBlock` made.
 *
 * It does not validate the structure: the builder wrote it from a definition it had validated.
 *
 * @param name The block's root class name, as in the source block.
 * @param payload The structure the builder wrote.
 * @returns A block: `{ name, definition }` with the structure as its definition.
 * @throws BlockError when the name is empty or the payload holds no structure.
 */
export const createWebBlock = <B extends AnyBlock>(
  name: B["name"],
  payload: WebPayload,
): B => {
  if (typeof name !== "string" || name === "") {
    throw new BlockError("a block name must be a non-empty string");
  }

  if (typeof payload?.structure !== "object" || payload.structure === null) {
    throw new BlockError(`${name} has no structure: run pnpm block:build`);
  }

  return { name, definition: payload.structure } as unknown as B;
};
