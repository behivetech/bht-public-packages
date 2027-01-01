// Following a spread object back to where a component file built it, for the `class-outside-spread` rule
// (component.ts reads the file; conventions.ts has the conventions): the object literals a spread
// may be, and whether a native file's `style` is the block's own, flattened.

import ts from "typescript";
import { walk } from "./syntax.ts";

/** Where a spread object may have been built: the values and the functions a file declares, by name. */
export interface Locals {
  readonly values: Map<string, ts.Expression[]>;
  readonly functions: Map<string, ts.FunctionLikeDeclaration>;
}

/** The names `const [rootProps, childProps] = useBlock(…)` binds. */
export interface OwnNames {
  readonly roots: Set<string>;
  readonly childFns: Set<string>;
}

/** How far a spread is followed back through variables and helpers before it is left alone. */
const FOLLOW_DEPTH = 6;

/**
 * The values `const name = …` and the functions `function name() {…}` / `const name = () => …` the file declares,
 * by name: where a spread object may have been built.
 */
export const readLocals = (file: ts.SourceFile): Locals => {
  const values = new Map<string, ts.Expression[]>();
  const functions = new Map<string, ts.FunctionLikeDeclaration>();

  walk(file, (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const init = node.initializer;

      if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
        functions.set(node.name.text, init);
      } else if (init) {
        values.set(node.name.text, [
          ...(values.get(node.name.text) ?? []),
          init,
        ]);
      }
    }
    if (ts.isFunctionDeclaration(node) && node.name) {
      functions.set(node.name.text, node);
    }
  });

  return { values, functions };
};

/** The expressions a function hands back: an arrow's body, or each `return`. */
const returnedBy = (fn: ts.FunctionLikeDeclaration): ts.Expression[] => {
  if (ts.isArrowFunction(fn) && !ts.isBlock(fn.body)) return [fn.body];
  const found: ts.Expression[] = [];

  walk(fn, (node) => {
    if (ts.isReturnStatement(node) && node.expression)
      found.push(node.expression);
  });

  return found;
};

/** An expression without the parentheses and casts around it. */
const unwrapped = (expression: ts.Expression): ts.Expression => {
  let inner = expression;

  while (
    ts.isParenthesizedExpression(inner) ||
    ts.isAsExpression(inner) ||
    ts.isNonNullExpression(inner)
  ) {
    inner = inner.expression;
  }

  return inner;
};

/**
 * Whether an expression is the block's own `style`: `.style` of the `useBlock` rootProps or of a `childProps(…)`
 * result (called in place, or bound to a name), or an array of only such values. Anything else (`custom.style`, an
 * object, a variable of the file) is not.
 *
 * @param own The names bound to the root props (`roots`) and to the child function (`childFns`) of a `useBlock`.
 */
const readsOwnStyle = (
  expression: ts.Expression,
  own: OwnNames,
  locals: Locals,
): boolean => {
  const inner = unwrapped(expression);
  let isOwn = false;

  if (ts.isArrayLiteralExpression(inner)) {
    isOwn =
      inner.elements.length > 0 &&
      inner.elements.every((element) => readsOwnStyle(element, own, locals));
  } else if (
    ts.isPropertyAccessExpression(inner) &&
    inner.name.text === "style"
  ) {
    const target = unwrapped(inner.expression);
    const isChildCall = (node: ts.Expression): boolean =>
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      own.childFns.has(node.expression.text);

    if (ts.isIdentifier(target)) {
      const values = locals.values.get(target.text) ?? [];

      isOwn =
        own.roots.has(target.text) ||
        (values.length > 0 &&
          values.every((value) => isChildCall(unwrapped(value))));
    } else {
      isOwn = isChildCall(target);
    }
  }

  return isOwn;
};

/**
 * A native file's `style` value that is the block's own: a call (`StyleSheet.flatten`, `StyleSheet.compose`) whose
 * every argument is the block's own style, written in place or in a variable of this file, since Svg does not flatten
 * an array style. An object written by hand, or one argument that is not the block's, is not.
 */
export const isCallOnOwnStyle = (
  value: ts.Expression | undefined,
  own: OwnNames,
  locals: Locals,
  depth = FOLLOW_DEPTH,
): boolean => {
  let found = false;

  if (value && depth > 0) {
    const inner = unwrapped(value);

    if (ts.isCallExpression(inner)) {
      const callee = unwrapped(inner.expression);

      found =
        ts.isPropertyAccessExpression(callee) &&
        ts.isIdentifier(callee.expression) &&
        callee.expression.text === "StyleSheet" &&
        ["flatten", "compose"].includes(callee.name.text) &&
        inner.arguments.length > 0 &&
        inner.arguments.every((argument) =>
          readsOwnStyle(argument, own, locals),
        );
    } else if (ts.isIdentifier(inner)) {
      const values = locals.values.get(inner.text) ?? [];

      found =
        values.length > 0 &&
        values.every((one) => isCallOnOwnStyle(one, own, locals, depth - 1));
    }
  }

  return found;
};

/**
 * The object literals an expression may be: itself, what a variable of this file was set to, what a helper of
 * this file returns, either side of a condition, and what an object spreads in turn. A spread of anything else
 * (props from `useBlock`, a rest) is not an object this file wrote, so it gives none.
 */
export const builtObjects = (
  expression: ts.Expression,
  locals: Locals,
  depth = FOLLOW_DEPTH,
): ts.ObjectLiteralExpression[] => {
  let found: ts.ObjectLiteralExpression[] = [];

  if (depth > 0) {
    const next = (inner: ts.Expression): ts.ObjectLiteralExpression[] =>
      builtObjects(inner, locals, depth - 1);

    if (ts.isObjectLiteralExpression(expression)) {
      found = [
        expression,
        ...expression.properties.flatMap((property) =>
          ts.isSpreadAssignment(property) ? next(property.expression) : [],
        ),
      ];
    } else if (ts.isIdentifier(expression)) {
      found = (locals.values.get(expression.text) ?? []).flatMap(next);
    } else if (
      ts.isCallExpression(expression) &&
      ts.isIdentifier(expression.expression) &&
      locals.functions.has(expression.expression.text)
    ) {
      found = returnedBy(
        locals.functions.get(
          expression.expression.text,
        ) as ts.FunctionLikeDeclaration,
      ).flatMap(next);
    } else if (ts.isConditionalExpression(expression)) {
      found = [...next(expression.whenTrue), ...next(expression.whenFalse)];
    } else if (
      ts.isParenthesizedExpression(expression) ||
      ts.isAsExpression(expression) ||
      ts.isNonNullExpression(expression)
    ) {
      found = next(expression.expression);
    }
  }

  return found;
};
