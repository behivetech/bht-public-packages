// What the block lint rules share: which files are what, and small readers of the TypeScript syntax tree. See
// conventions.ts for the rules. The lint files import each other with their `.ts` extension, so the repository's own
// `pnpm check:blocks` loads them from source with Node, without a build.

import ts from "typescript";

export const BLOCK_FILE = /\.block\.ts$/;
// Written by the builder beside the source (contract 11.1).
export const GENERATED = /\.block\.(?:web|native)\.ts$/;
export const SOURCE = /\.tsx?$/;
// Tests and examples render a component from outside; they are not the
// component. Declaration files hold no code.
export const NOT_A_COMPONENT =
  /(?:\.(?:spec|test|test-d|example)\.[mc]?tsx?|\.d\.ts|(?:^|\/)__tests__\/.*)$/;
export const STYLESHEET = /\.module\.scss$/;
// An import of a block file or of a module the builder wrote from it (`.block.web`, `.block.native`), by any
// path; the capture is the block file's base name.
export const BLOCK_IMPORT =
  /(?:^|\/)([^/]+\.block)(?:\.(?:web|native))?(?:\.[jt]s)?$/;
export const HOOKS: readonly string[] = ["useBlock", "resolveBlock"];
// The types of @behivetech/blocks.core that stand for every variant of a block.
export const VARIANT_TYPES: readonly string[] = [
  "VariantsOf",
  "VariantProps",
  "VariantNames",
];
// And the one that stands for every child.
export const CHILD_TYPES: readonly string[] = ["ChildNames"];

/** One finding of a rule: where it is in the file, which rule and what is wrong. */
export interface Problem {
  readonly line: number;
  readonly rule: string;
  readonly message: string;
}

/** A finding with the file it is in. */
export interface FileProblem extends Problem {
  readonly file: string;
}

export const parse = (name: string, source: string): ts.SourceFile =>
  ts.createSourceFile(
    name,
    source,
    ts.ScriptTarget.Latest,
    true,
    name.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

export const lineOf = (node: ts.Node): number =>
  node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1;

export const walk = (node: ts.Node, visit: (node: ts.Node) => void): void => {
  visit(node);
  ts.forEachChild(node, (child) => walk(child, visit));
};

export const isCallTo = (
  node: ts.Node,
  names: readonly string[],
): node is ts.CallExpression =>
  ts.isCallExpression(node) &&
  ts.isIdentifier(node.expression) &&
  names.includes(node.expression.text);

/** The text of a key written plainly (`label`, `"label"`); null for a computed one. */
export const plainKey = (name: ts.Node | undefined): string | null =>
  name && (ts.isIdentifier(name) || ts.isStringLiteralLike(name))
    ? name.text
    : null;

export const hasExport = (node: ts.Node): boolean =>
  (ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []) : []).some(
    (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
  );

/** The strings an expression can be when it is written with literals only; null when it cannot be read. */
export const literalsOf = (expression: ts.Expression): string[] | null => {
  let found: string[] | null = null;

  if (ts.isStringLiteralLike(expression)) {
    found = [expression.text];
  } else if (
    ts.isParenthesizedExpression(expression) ||
    ts.isAsExpression(expression) ||
    ts.isSatisfiesExpression(expression)
  ) {
    found = literalsOf(expression.expression);
  } else if (ts.isConditionalExpression(expression)) {
    const yes = literalsOf(expression.whenTrue);
    const no = literalsOf(expression.whenFalse);

    found = yes && no ? [...yes, ...no] : null;
  }

  return found;
};

/** Every string and every object key written in a file: where a name the call does not spell out may be. */
export const mentionsIn = (file: ts.SourceFile): Set<string> => {
  const found = new Set<string>();

  walk(file, (node) => {
    if (ts.isStringLiteralLike(node)) found.add(node.text);
    if (
      (ts.isPropertyAssignment(node) ||
        ts.isShorthandPropertyAssignment(node)) &&
      plainKey(node.name) !== null
    ) {
      found.add(plainKey(node.name) as string);
    }
  });

  return found;
};

/** Whether an identifier is read here, not declared or used as a property's name. */
export const isReference = (node: ts.Identifier): boolean => {
  const parent = node.parent;

  return !(
    ((ts.isBindingElement(parent) ||
      ts.isPropertyAccessExpression(parent) ||
      ts.isPropertyAssignment(parent) ||
      ts.isVariableDeclaration(parent) ||
      ts.isParameter(parent) ||
      ts.isJsxAttribute(parent)) &&
      parent.name === node) ||
    (ts.isBindingElement(parent) && parent.propertyName === node) ||
    ts.isImportSpecifier(parent) ||
    ts.isImportClause(parent) ||
    ts.isNamespaceImport(parent)
  );
};

/** `style="currency"` is a prop of that name, not a style: only a string says so for sure. */
export const isString = (
  value: ts.Node | undefined,
): value is ts.StringLiteralLike | ts.JsxExpression =>
  value !== undefined &&
  (ts.isStringLiteralLike(value) ||
    (ts.isJsxExpression(value) &&
      value.expression !== undefined &&
      ts.isStringLiteralLike(value.expression)));
