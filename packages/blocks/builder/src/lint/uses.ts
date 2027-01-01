// Following what a component does with the result of `useBlock` or
// `resolveBlock`: the variants it passes and the children it asks for. See
// conventions.ts for the conventions.

import ts from "typescript";
import { literalsOf, plainKey } from "./syntax.ts";

/** What one file passes to `useBlock` or `resolveBlock` for one block (see `newUse`). */
export interface Use {
  readonly variants: Set<string>;
  readonly children: Set<string>;
  dynamicVariants: boolean;
  dynamicChildren: boolean;
  opaqueVariants: boolean;
  opaqueChildren: boolean;
}

/**
 * What one file passes to `useBlock` or `resolveBlock` for one block. A name
 * the call spells out is in a set. What the call does not spell out is one of
 * two things, and neither is ever "unused" on its own:
 * - `dynamic`: the name is a value the file computes (a computed key, a child
 *   name in a variable); it counts as used when it is written in `mentions`.
 * - `opaque`: the names leave what the check can follow (a variants object in a
 *   variable or a spread, a result that is returned or passed on); that block's
 *   children or variants are not judged at all.
 */
const newUse = (): Use => ({
  variants: new Set(),
  children: new Set(),
  dynamicVariants: false,
  dynamicChildren: false,
  opaqueVariants: false,
  opaqueChildren: false,
});

export const readVariants = (
  argument: ts.Expression | undefined,
  use: Use,
): void => {
  if (!argument) return;
  if (!ts.isObjectLiteralExpression(argument)) {
    use.opaqueVariants = true;

    return;
  }
  for (const property of argument.properties) {
    if (ts.isSpreadAssignment(property)) {
      use.opaqueVariants = true;
      continue;
    }
    const key = plainKey(property.name);
    const computed =
      property.name && ts.isComputedPropertyName(property.name)
        ? literalsOf(property.name.expression)
        : null;

    if (key !== null) use.variants.add(key);
    else if (computed) computed.forEach((name) => use.variants.add(name));
    else use.dynamicVariants = true;
  }
};

/** The record of one file's uses, and the functions that fill it. */
export interface UseTracker {
  /** Block key to use. */
  readonly uses: Map<string, Use>;
  readonly useOf: (key: string) => Use;
  /** What is done with a result where it stands. */
  readonly follow: (node: ts.Node, keys: string[], hook: string) => void;
  readonly readChildCall: (call: ts.CallExpression, keys: string[]) => void;
  readonly opaque: (keys: string[]) => void;
  /** Local names, each to the block keys it stands for: the functions that give a child's props. */
  readonly childFunctions: Map<string, string[]>;
  /** A whole `useBlock` result. */
  readonly tuples: Map<string, string[]>;
  /** A whole `resolveBlock` result. */
  readonly results: Map<string, string[]>;
}

export const trackUses = (): UseTracker => {
  const uses = new Map<string, Use>();
  const useOf = (key: string): Use => {
    let use = uses.get(key);

    if (!use) {
      use = newUse();
      uses.set(key, use);
    }

    return use;
  };
  const childFunctions = new Map<string, string[]>();
  const tuples = new Map<string, string[]>();
  const results = new Map<string, string[]>();
  const remember = (
    map: Map<string, string[]>,
    local: string,
    keys: string[],
  ): void => {
    map.set(local, [...(map.get(local) ?? []), ...keys]);
  };
  const opaque = (keys: string[]): void =>
    keys.forEach((key) => {
      useOf(key).opaqueChildren = true;
    });
  const readChildCall = (call: ts.CallExpression, keys: string[]): void => {
    const names = call.arguments[0] ? literalsOf(call.arguments[0]) : null;

    for (const key of keys) {
      if (names) names.forEach((child) => useOf(key).children.add(child));
      else useOf(key).dynamicChildren = true;
    }
  };
  /** A result bound to a name or a pattern: `[rootProps, childProps]`, `{ root, child }`, `resolved`. */
  const bind = (target: ts.BindingName, keys: string[], hook: string): void => {
    if (ts.isIdentifier(target)) {
      remember(hook === "useBlock" ? tuples : results, target.text, keys);
    } else if (hook === "useBlock" && ts.isArrayBindingPattern(target)) {
      const [first, second] = target.elements;
      const rest = [first, second].some(
        (element) =>
          element && ts.isBindingElement(element) && element.dotDotDotToken,
      );

      if (rest) opaque(keys);
      else if (!second || ts.isOmittedExpression(second)) return;
      else if (ts.isIdentifier(second.name)) {
        remember(childFunctions, second.name.text, keys);
      } else opaque(keys);
    } else if (hook === "resolveBlock" && ts.isObjectBindingPattern(target)) {
      for (const element of target.elements) {
        const property = (element.propertyName ?? element.name).getText();

        if (element.dotDotDotToken) opaque(keys);
        else if (property !== "child") continue;
        else if (ts.isIdentifier(element.name)) {
          remember(childFunctions, element.name.text, keys);
        } else opaque(keys);
      }
    } else {
      opaque(keys);
    }
  };
  /** What is done with a result where it stands: `node` is the hook call or a name bound to its result. */
  const follow = (node: ts.Node, keys: string[], hook: string): void => {
    const parent = node.parent;

    if (ts.isVariableDeclaration(parent) && parent.initializer === node) {
      bind(parent.name, keys, hook);
    } else if (ts.isExpressionStatement(parent)) {
      // called and dropped
    } else if (
      hook === "useBlock" &&
      ts.isElementAccessExpression(parent) &&
      parent.expression === node &&
      ts.isNumericLiteral(parent.argumentExpression)
    ) {
      // result[0] is the root's props, result[1]("label") a child's
      if (parent.argumentExpression.text === "0") return;
      const call = parent.parent;

      if (
        parent.argumentExpression.text === "1" &&
        ts.isCallExpression(call) &&
        call.expression === parent
      ) {
        readChildCall(call, keys);
      } else opaque(keys);
    } else if (
      hook === "resolveBlock" &&
      ts.isPropertyAccessExpression(parent) &&
      parent.expression === node &&
      ["root", "child"].includes(parent.name.text)
    ) {
      const call = parent.parent;

      if (parent.name.text === "root") return;
      if (ts.isCallExpression(call) && call.expression === parent) {
        readChildCall(call, keys);
      } else opaque(keys);
    } else {
      // returned, passed on, spread: whoever gets it may ask for any child
      opaque(keys);
    }
  };

  return {
    uses,
    useOf,
    follow,
    readChildCall,
    opaque,
    childFunctions,
    tuples,
    results,
  };
};
