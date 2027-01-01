import type { WebNode, WebStructure } from "@behivetech/blocks.core";
import type { Where } from "./build-error.js";
import { ROOT, type Scope } from "./native-pieces.js";
import { scopesOf } from "./native-scopes.js";
import { partition, type Node, type Parts } from "./partition.js";

/** What a node of the structure holds of one scope: its fixed `a11y` and its `vars` names, each only when it declares any. */
const nodeOf = (
  scope: Scope | undefined,
  keys: readonly ("a11y" | "vars")[],
): WebNode => {
  const parts: Parts | undefined = scope?.parts;
  const kept = (map: Node | undefined): Node | undefined =>
    map && Object.keys(map).length > 0 ? map : undefined;
  const a11y = keys.includes("a11y") ? kept(parts?.a11y) : undefined;
  const vars = keys.includes("vars") ? kept(parts?.vars) : undefined;

  return {
    ...(a11y ? { a11y } : {}),
    ...(vars ? { vars: vars as Record<string, string> } : {}),
  };
};

/**
 * The block without its styles, for a web bundle: the names of its children and variants, the fixed `a11y`
 * of each node (the root, a child, a variant, a variant's copy of a child) and the `vars` maps of the root
 * and the children. A variant lists only the child copies that carry an `a11y` (the one thing the runtime
 * reads there), so a variant with nothing is `sm: {}`; the root's children keep every key, because the key is
 * how the runtime knows the child exists. It is written from the compiled parts, never copied from the
 * definition, so a key a block can carry in the future cannot reach a browser bundle by being copied: a style
 * value, a token, a hatch and `hitSlop` are not read here.
 */
export const webStructureOf = (
  root: Parts,
  scopes: readonly Scope[],
): WebStructure => {
  const scopeOf = (node: string, variant?: string) =>
    scopes.find((scope) => scope.node === node && scope.variant === variant);
  const children = Object.fromEntries(
    Object.keys(root.children).map((child) => [
      child,
      nodeOf(scopeOf(child), ["a11y", "vars"]),
    ]),
  );
  const variants = Object.fromEntries(
    Object.keys(root.variants).map((variant) => {
      const copies = scopes
        .filter((scope) => scope.variant === variant && scope.node !== ROOT)
        .map((scope) => [scope.node, nodeOf(scope, ["a11y"])] as const)
        .filter(([, copy]) => Object.keys(copy).length > 0);

      return [
        variant,
        {
          ...nodeOf(scopeOf(ROOT, variant), ["a11y"]),
          ...(copies.length > 0
            ? { children: Object.fromEntries(copies) }
            : {}),
        },
      ];
    }),
  );

  return {
    ...nodeOf(scopeOf(ROOT), ["a11y", "vars"]),
    children,
    variants,
  };
};

/**
 * The web structure of one block, from its definition.
 *
 * @throws BuildError naming the file and the key of whatever is not valid.
 */
export const compileWeb = (
  name: string,
  definition: unknown,
  file: string,
): WebStructure => {
  const where: Where = { file, path: name };
  const root = partition("root", definition, where);

  return webStructureOf(root, scopesOf(name, root, file));
};
