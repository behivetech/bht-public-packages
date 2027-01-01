import { ROOT, type Scope } from "./native-pieces.js";
import { type Parts } from "./partition.js";

/** `{ a11y }` of a scope when it declares any, so the structure carries accessibility and nothing else of the node. */
const a11yOf = (scope: Scope | undefined): Record<string, unknown> =>
  scope && Object.keys(scope.parts.a11y).length > 0
    ? { a11y: scope.parts.a11y }
    : {};

/**
 * The block without its styles: the names of its children and variants, the root's `hitSlop`, and the
 * accessibility each node declares (contract 5.3: names, accessibility, hitSlop), which native resolves at
 * run time from the variants that are on.
 */
export const structureOf = (
  root: Parts,
  scopes: readonly Scope[],
): Record<string, unknown> => {
  const scopeOf = (node: string, variant?: string) =>
    scopes.find((scope) => scope.node === node && scope.variant === variant);
  const children = Object.fromEntries(
    Object.keys(root.children).map((child) => [child, a11yOf(scopeOf(child))]),
  );
  const variants = Object.fromEntries(
    Object.keys(root.variants).map((variant) => [
      variant,
      {
        ...a11yOf(scopeOf(ROOT, variant)),
        children: Object.fromEntries(
          scopes
            .filter((scope) => scope.variant === variant && scope.node !== ROOT)
            .map((scope) => [scope.node, a11yOf(scope)]),
        ),
      },
    ]),
  );

  return {
    ...a11yOf(scopeOf(ROOT)),
    ...(root.native.hitSlop === undefined
      ? {}
      : { hitSlop: root.native.hitSlop }),
    ...(Object.keys(children).length ? { children } : {}),
    ...(Object.keys(variants).length ? { variants } : {}),
  };
};
