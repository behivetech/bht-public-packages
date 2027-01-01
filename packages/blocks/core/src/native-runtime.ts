import { BlockError } from "./block-error.js";
import type { NativePayload } from "./native-types.js";
import type { AnyBlock } from "./types.js";

/** The styles of each native block, kept off the block itself so `block.definition` stays structure only. */
const payloads = new WeakMap<object, NativePayload<AnyBlock>>();

/**
 * Makes the block a generated `<name>.block.native.ts` exports. It has the same type as the source block
 * (`typeof source`), so a renderer and `useBlock` are typed alike on both platforms, and holds the
 * StyleSheets and the plan that native `resolveBlock` reads.
 *
 * @param name The block's root class name, as in the source block.
 * @param payload The structure, the sheets per scheme and the plan the builder wrote.
 * @returns A block: `{ name, definition }` with the structure as its definition.
 * @throws BlockError when the name is empty.
 */
export const createNativeBlock = <B extends AnyBlock>(
  name: B["name"],
  payload: NativePayload<B>,
): B => {
  if (typeof name !== "string" || name === "") {
    throw new BlockError("a block name must be a non-empty string");
  }
  const block = { name, definition: payload.structure } as unknown as B;

  payloads.set(block, payload as unknown as NativePayload<AnyBlock>);

  return block;
};

/** The payload of a block made by `createNativeBlock`, or `undefined` for a block made by `defineBlock`. */
export const nativePayloadOf = (
  block: AnyBlock,
): NativePayload<AnyBlock> | undefined => payloads.get(block);
