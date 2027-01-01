import { resolveBlock } from "./resolve-block.js";
import type {
  AnyBlock,
  ArgFor,
  ResolvedBlock,
  RootInput,
  VariantProps,
  WebProps,
} from "./types.js";

/**
 * The props to spread on a block's elements: `rootProps` on the root, `childProps("name")` on a child.
 * One call for every platform; this is the web one (the native one is `use-block.native.ts`, imported from `@behivetech/blocks.core/native`).
 *
 * It calls no React hook (no `useState`, `useMemo`, `useContext` or `useId`) and imports nothing from
 * React, so a registry package that uses it needs no `"use client"` and stays importable from a server
 * component. Hover and focus are CSS. It is named `use*` so the rules of hooks apply at every call
 * site, which keeps the native hook, which does hold state, a drop-in behind the same call. It is a
 * thin layer over `resolveBlock`, so there is one implementation of the class names.
 *
 * @param block A block made by `defineBlock`.
 * @param variants Flat booleans, one optional key per variant the block declares; a computed key from
 * a union of variant names is accepted, an unknown one is a type error.
 * @param options The consumer's `className`, merged into the root's classes as `getClassName` does, and the
 * root's runtime accessibility values (`a11y: { label }`): required, with a `label` or a `labelledBy`, when the root's
 * role needs one (`dialog`, `slider`, `img`, ...), so an unnamed one is a type error; `named: true` stands in for
 * them when the element is named where it is rendered (by Radix, a `<label for>`, the consumer's `aria-label`). A child's go in
 * `childProps("name", { a11y })`, required the same way. `styles` is an override block made by `defineBlock`
 * (a component forwards its `styles` prop): its classes follow the block's own.
 * @returns `[rootProps, childProps]`.
 * @example
 * ```tsx
 * const [rootProps, childProps] = useBlock(button, { [variant]: true, loading }, { className });
 * return <button {...rootProps}><span {...childProps("label")}>{label}</span></button>;
 * ```
 */
export const useBlock = <B extends AnyBlock>(
  block: B,
  variants: VariantProps<B>,
  ...options: ArgFor<RootInput<B>>
): readonly [rootProps: WebProps, childProps: ResolvedBlock<B>["child"]] => {
  const { root, child } = resolveBlock(block, variants, options[0]);

  return [root, child];
};
