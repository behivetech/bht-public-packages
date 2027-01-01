// What a file of a block package loads, read with TypeScript for the packaging rules (packaging.ts): every
// module it imports, in whichever syntax, and the stylesheets its tsup config bundles. Comments and strings are
// never misread as imports, and what loads nothing at run time (`import type`) is left out.

import ts from "typescript";

export const STYLESHEET = /\.s?css$/;

const lineIn = (file: ts.SourceFile, node: ts.Node): number =>
  file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;

/** Whether an import or export list names only types: `import type`, or every element written `type X`. */
const typeOnly = (
  declaration: { readonly isTypeOnly?: boolean },
  elements: readonly ts.ImportOrExportSpecifier[],
): boolean =>
  declaration.isTypeOnly ||
  (elements.length > 0 && elements.every((element) => element.isTypeOnly));

/** A source file parsed by TypeScript, with its top-level statements. */
const statementsOf = (
  name: string,
  text: string,
): { file: ts.SourceFile; statements: ts.NodeArray<ts.Statement> } => {
  const file = ts.createSourceFile(
    name,
    text,
    ts.ScriptTarget.Latest,
    true,
    /\.tsx$/.test(name) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  return { file, statements: file.statements };
};

/** The specifier node of a top-level statement that loads a module, or `undefined` for one that loads nothing. */
const declaredSpecifier = (
  statement: ts.Statement,
): ts.Expression | undefined => {
  let specifier: ts.Expression | undefined;

  if (ts.isImportDeclaration(statement)) {
    const clause = statement.importClause;
    const named =
      clause?.namedBindings && ts.isNamedImports(clause.namedBindings)
        ? clause.namedBindings.elements
        : [];
    const only = clause
      ? clause.isTypeOnly || (!clause.name && typeOnly({}, named))
      : false;

    specifier = only ? undefined : statement.moduleSpecifier;
  } else if (ts.isExportDeclaration(statement) && statement.moduleSpecifier) {
    const named =
      statement.exportClause && ts.isNamedExports(statement.exportClause)
        ? statement.exportClause.elements
        : [];

    specifier = typeOnly(statement, named)
      ? undefined
      : statement.moduleSpecifier;
  } else if (
    // `import card = require("./card.block")`
    ts.isImportEqualsDeclaration(statement) &&
    !statement.isTypeOnly &&
    ts.isExternalModuleReference(statement.moduleReference)
  ) {
    specifier = statement.moduleReference.expression;
  }

  return specifier;
};

/** Whether a call loads a module: `import("…")`, or `require("…")`. */
const isLoadCall = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) &&
  (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
    (ts.isIdentifier(node.expression) && node.expression.text === "require"));

/**
 * The calls that load a module anywhere in the file, each with its specifier node: `import("…")` and
 * `require("…")`. A path built at run time (`import(name)`) is not a string, so the caller leaves it out.
 */
const loadCalls = (
  file: ts.SourceFile,
): { at: ts.Node; specifier: ts.Expression }[] => {
  const found: { at: ts.Node; specifier: ts.Expression }[] = [];
  const visit = (node: ts.Node): void => {
    const argument = isLoadCall(node) ? node.arguments[0] : undefined;

    if (argument) found.push({ at: node, specifier: argument });
    ts.forEachChild(node, visit);
  };

  visit(file);

  return found;
};

/**
 * Every module a file loads, with the line of the statement or call that loads it: `import` and
 * `export ... from` declarations (type-only ones left out), `import x = require("…")`, and `import("…")` and
 * `require("…")` calls wherever they are written.
 *
 * @param name File name, which says whether it holds JSX.
 * @param text Its text.
 * @returns The declarations in the order written, then the calls.
 */
export const importsOf = (
  name: string,
  text: string,
): { specifier: string; line: number }[] => {
  const { file, statements } = statementsOf(name, text);
  const declared = statements.flatMap((statement) => {
    const specifier = declaredSpecifier(statement);

    return specifier ? [{ at: statement, specifier }] : [];
  });

  return [...declared, ...loadCalls(file)].flatMap(({ at, specifier }) =>
    ts.isStringLiteralLike(specifier)
      ? [{ specifier: specifier.text, line: lineIn(file, at) }]
      : [],
  );
};

/** The `noExternal` entries of a tsup config that are stylesheets, with their lines. */
export const noExternalStylesheets = (
  text: string,
): { specifier: string; line: number }[] => {
  const { file } = statementsOf("tsup.config.ts", text);
  const found: { specifier: string; line: number }[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isPropertyAssignment(node) &&
      node.name.getText(file) === "noExternal" &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      node.initializer.elements
        .filter(ts.isStringLiteralLike)
        .filter((entry) => STYLESHEET.test(entry.text))
        .forEach((entry) =>
          found.push({ specifier: entry.text, line: lineIn(file, entry) }),
        );
    }
    ts.forEachChild(node, visit);
  };

  visit(file);

  return found;
};
