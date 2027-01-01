import ts from "typescript";
import { toKey } from "./to-key.js";
import { templateKeys, variantKeysOf } from "./template-keys.js";

/** The `getClassName` call of a component: what it was given and the names it binds. */
export interface ClassNameCall {
  readonly statement: ts.VariableStatement;
  readonly rootClass: string;
  readonly rootName?: string;
  readonly childName?: string;
  readonly modifiers?: ts.Expression;
  /** The `className` option as source: `className`, or the expression written. */
  readonly className?: string;
}

const parse = (text: string, path = "component.tsx"): ts.SourceFile =>
  ts.createSourceFile(
    path,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

const nameOf = (name: ts.PropertyName): string | undefined =>
  ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : undefined;

const callOf = (
  declaration: ts.VariableDeclaration,
): ts.CallExpression | undefined => {
  const init = declaration.initializer;

  return init &&
    ts.isCallExpression(init) &&
    ts.isIdentifier(init.expression) &&
    init.expression.text === "getClassName"
    ? init
    : undefined;
};

const bindings = (
  declaration: ts.VariableDeclaration,
): { rootName?: string; childName?: string } | undefined => {
  const [first, second] = ts.isArrayBindingPattern(declaration.name)
    ? declaration.name.elements
    : [];
  const rootName =
    first && ts.isBindingElement(first) && ts.isIdentifier(first.name)
      ? first.name.text
      : undefined;
  const childName =
    second && ts.isBindingElement(second) && ts.isIdentifier(second.name)
      ? second.name.text
      : undefined;

  return rootName || childName ? { rootName, childName } : undefined;
};

const OPTIONS = ["rootClass", "modifiers", "className", "styles"];

/** The options of the call, or why a component cannot be read. */
const options = (
  call: ts.CallExpression,
): Omit<ClassNameCall, "statement" | "rootName" | "childName"> | string => {
  const argument = call.arguments[0];
  const found: {
    rootClass?: string;
    modifiers?: ts.Expression;
    className?: string;
  } = {};
  let problem: string | undefined;

  if (!argument || !ts.isObjectLiteralExpression(argument)) {
    return "getClassName is not called with an object written in the call";
  }
  argument.properties.forEach((property) => {
    const name = property.name ? nameOf(property.name) : undefined;

    if (!name || !OPTIONS.includes(name)) {
      problem = `the getClassName option \`${property.getText()}\` has no block form`;
    } else if (
      name === "rootClass" &&
      ts.isPropertyAssignment(property) &&
      ts.isStringLiteral(property.initializer)
    ) {
      found.rootClass = property.initializer.text;
    } else if (name === "modifiers" && ts.isPropertyAssignment(property)) {
      found.modifiers = property.initializer;
    } else if (name === "className") {
      found.className = ts.isShorthandPropertyAssignment(property)
        ? "className"
        : (property as ts.PropertyAssignment).initializer.getText();
    }
  });

  return (
    problem ??
    (found.rootClass
      ? {
          rootClass: found.rootClass,
          modifiers: found.modifiers,
          className: found.className,
        }
      : "rootClass is not a string written in the call")
  );
};

/** The `getClassName` calls of a component file, each bound to `[root, child]`. */
export const findCalls = (
  text: string,
  path?: string,
): Array<ClassNameCall | { problem: string }> => {
  const file = parse(text, path);
  const calls: Array<ClassNameCall | { problem: string }> = [];

  const visit = (node: ts.Node): void => {
    if (ts.isVariableStatement(node)) {
      node.declarationList.declarations.forEach((declaration) => {
        const call = callOf(declaration);
        const bound = bindings(declaration);

        if (call && !bound) {
          calls.push({
            problem: `${node.getText().slice(0, 60)}: getClassName's result is not bound to [rootClass, getChildClass]`,
          });
        } else if (call && bound) {
          const read = options(call);

          calls.push(
            typeof read === "string"
              ? { problem: read }
              : { statement: node, ...bound, ...read },
          );
        }
      });
    }
    ts.forEachChild(node, visit);
  };

  visit(file);

  return calls;
};

const DECLARATIONS = [
  ts.isVariableDeclaration,
  ts.isParameter,
  ts.isBindingElement,
  ts.isFunctionDeclaration,
  ts.isClassDeclaration,
  ts.isImportSpecifier,
  ts.isImportClause,
];

/** Every name the file declares (variables, parameters, functions, imports): the block's own must not be one. */
export const declaredNames = (text: string): Set<string> => {
  const names = new Set<string>();

  const visit = (node: ts.Node): void => {
    if (
      ts.isIdentifier(node) &&
      DECLARATIONS.some(
        (is) =>
          is(node.parent) && (node.parent as ts.NamedDeclaration).name === node,
      )
    ) {
      names.add(node.text);
    }
    ts.forEachChild(node, visit);
  };

  visit(parse(text));

  return names;
};

const modifierKeysWritten = (modifiers: ts.Expression | undefined): string[] =>
  modifiers && ts.isObjectLiteralExpression(modifiers)
    ? modifiers.properties.flatMap((property) => {
        const name = property.name;
        let key: string | undefined;

        if (name && ts.isStringLiteral(name)) {
          key = toKey(name.text);
        } else if (name && ts.isIdentifier(name)) {
          key = name.text;
        }

        return key ? [key] : [];
      })
    : [];

/** The variant keys the component passes in the modifiers object it writes (a computed key is not known). */
export const modifierKeys = (call: ClassNameCall): string[] => {
  const { modifiers } = call;
  const templated = templateKeys(call).flatMap((key) => [
    ...variantKeysOf(key).values(),
  ]);

  return [...templated, ...modifierKeysWritten(modifiers)];
};
