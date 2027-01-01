import { failAt, within, type Where } from "./build-error.js";
import { hatchPairs, ROOT, type Scope } from "./native-pieces.js";
import { fontSizeOfEntry, type NativeContext } from "./native-value.js";
import { type Node, type Parts } from "./partition.js";
import { named } from "./rules.js";
import { type ColorScheme } from "./constants.js";

/*
 * The scopes of a block on native: the root, each child, each variant and each child under a variant, in the
 * order the web builder writes its rules (contract 5.2), and how each node is converted.
 */

/** The scopes of a block in the order the web builder writes its rules (contract 5.2). */
export const scopesOf = (name: string, root: Parts, file: string): Scope[] => {
  const where: Where = { file, path: name };
  const children = named(root.children, "child", within(where, "children"));
  const declared = children.map(([child]) => child);
  const variants = named(root.variants, "variant", within(where, "variants"));

  return [
    { key: ROOT, node: ROOT, declared, parts: root, where },
    ...children.map(([child, parts, at]): Scope => ({
      key: `__${child}`,
      node: child,
      declared,
      parts,
      where: at,
    })),
    ...variants.flatMap(([variant, parts, at]) => [
      { key: `--${variant}`, node: ROOT, variant, declared, parts, where: at },
      ...named(parts.children, "child", within(at, "children")).map(
        ([child, childParts, childAt]): Scope => {
          if (!declared.includes(child)) {
            throw failAt(childAt, "is not declared in the top-level children");
          }

          return {
            key: `--${variant}__${child}`,
            node: child,
            variant,
            declared,
            parts: childParts,
            where: childAt,
          };
        },
      ),
    ]),
  ];
};

const entryKeys = (entry: Node): string[] =>
  Object.keys(entry).filter((key) => key !== "states" && key !== "hitSlop");

/** Whether a scope's own entry (its declarations and its `native` hatch) writes a `flexDirection`. */
const setsDirection = (scope: Scope): boolean =>
  scope.parts.style.some(([key]) => key === "flexDirection") ||
  entryKeys(scope.parts.native).includes("flexDirection");

/** How each node is converted: whether it gets a row direction, and its base entry's font size. */
export const contextOf = (
  scopes: readonly Scope[],
  scheme: ColorScheme,
): Map<string, NativeContext> =>
  new Map(
    [...new Set(scopes.map((scope) => scope.node))].map((node) => {
      const own = scopes.filter((scope) => scope.node === node);
      const base = own.find((scope) => scope.variant === undefined);
      const baseFontSize = base
        ? fontSizeOfEntry(
            // the hatch's fontSize is the one written, so it is read first
            [...hatchPairs(base.parts), ...base.parts.style],
            { scheme, row: false },
            base.where,
          )
        : undefined;

      return [
        node,
        { scheme, baseFontSize, row: !(base && setsDirection(base)) },
      ] as const;
    }),
  );
