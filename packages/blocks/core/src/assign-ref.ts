import type { Ref } from "react";

/**
 * Hands an element to a ref of either kind: for a renderer that needs its own hold of an element and still passes
 * the consumer's `ref` on to it (React 19 gives a component its consumer's `ref` as a prop).
 *
 * A callback ref may return a cleanup (React 19): React then calls that cleanup when the element detaches and
 * never calls the ref with `null`. A callback ref that calls this one therefore returns a cleanup of its own,
 * which calls the returned cleanup when there is one and `assignRef(ref, null)` when there is none.
 *
 * @param ref A callback ref or a ref object, or nothing.
 * @param node The element, or `null` as it unmounts.
 * @returns The cleanup a callback ref returned, when it returned one.
 */
export const assignRef = <T>(
  ref: Ref<T> | undefined,
  node: T | null,
): (() => void) | undefined => {
  if (typeof ref === "function") {
    const cleanup = ref(node);

    return typeof cleanup === "function" ? cleanup : undefined;
  }

  if (ref) {
    ref.current = node;
  }

  return undefined;
};
