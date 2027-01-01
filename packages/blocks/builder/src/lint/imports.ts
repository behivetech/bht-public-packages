// Reading a component file's imports: which blocks of its folder it names and
// under what, and how it names the hooks. See conventions.ts.

import ts from "typescript";
import { BLOCK_IMPORT, HOOKS, STYLESHEET, lineOf } from "./syntax.ts";

/** An import of a block by a path that is not relative. */
export interface AliasedImport {
  readonly line: number;
  readonly specifier: string;
  readonly blockFile: string;
}

/** What a source file imports, as far as blocks go. */
export interface Imports {
  /** Local name to `<block file>#<export>`, imported as a value. */
  readonly bindings: Map<string, string>;
  /** The same, imported as a type only. */
  readonly typeBindings: Map<string, string>;
  /** Local name to block file. */
  readonly namespaces: Map<string, string>;
  readonly imported: Set<string>;
  readonly stylesheets: { line: number; specifier: string }[];
  readonly localImports: string[];
  readonly aliased: AliasedImport[];
  readonly importsBlock: boolean;
  /**
   * Whether an expression names a block imported from another folder (`../card/card.block.web`) as a value: its
   * file is not in this folder, so its names are not followed, but a hook called with it is still a hook call.
   */
  readonly isForeignBlock: (expression: ts.Node | undefined) => boolean;
  /** The hook a call's callee is: by its own name, an import alias, or `<namespace>.useBlock`. */
  readonly hookOf: (callee: ts.Expression) => string | null;
  /** The `<block file>#<export>` an expression names, read through the given maps. */
  readonly blockOf: (
    expression: ts.Node | undefined,
    maps?: Map<string, string>[],
  ) => string | null;
}

/**
 * What a source file imports, as far as blocks go.
 *
 * @param file The parsed file.
 * @param blockFileOf The block file of the folder an import specifier names, or null.
 */
export const readImports = (
  file: ts.SourceFile,
  blockFileOf: (specifier: string) => string | null,
): Imports => {
  const bindings = new Map<string, string>();
  const typeBindings = new Map<string, string>();
  const namespaces = new Map<string, string>();
  // local name → the hook it is
  const hooks = new Map<string, string>(HOOKS.map((hook) => [hook, hook]));
  const imported = new Set<string>();
  const stylesheets: Imports["stylesheets"] = [];
  const localImports: string[] = [];
  const aliased: AliasedImport[] = [];
  // names bound to a block of a folder this file does not sit in: local name, and namespace names
  const foreign = new Set<string>();
  const foreignNamespaces = new Set<string>();
  // Whether the file imports a block as a value, from its own folder or from
  // another: that makes it a block component. Whether a block's names are
  // used is judged from the block's own folder only.
  let importsBlock = false;

  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    if (!ts.isStringLiteralLike(statement.moduleSpecifier)) continue;
    const specifier = statement.moduleSpecifier.text;
    const blockFile = blockFileOf(specifier);
    const clause = statement.importClause;
    const named =
      clause?.namedBindings && ts.isNamedImports(clause.namedBindings)
        ? clause.namedBindings.elements
        : [];
    const typeOnly =
      clause?.isTypeOnly ||
      (clause !== undefined &&
        !clause.name &&
        named.length > 0 &&
        named.every((element) => element.isTypeOnly));

    for (const element of named) {
      const original = (element.propertyName ?? element.name).text;

      if (HOOKS.includes(original)) hooks.set(element.name.text, original);
    }
    if (specifier.startsWith("./") && !BLOCK_IMPORT.test(specifier)) {
      localImports.push(specifier);
    }
    if (!typeOnly && STYLESHEET.test(specifier)) {
      stylesheets.push({ line: lineOf(statement), specifier });
    }
    const isBlockImport = !typeOnly && BLOCK_IMPORT.test(specifier);

    if (isBlockImport) {
      if (specifier.startsWith(".")) {
        importsBlock = true;
      } else {
        aliased.push({
          line: lineOf(statement),
          specifier,
          blockFile: `${BLOCK_IMPORT.exec(specifier)?.[1] ?? ""}.ts`,
        });
      }
    }
    if (!blockFile) {
      if (isBlockImport) {
        if (clause?.name) foreign.add(clause.name.text);
        if (
          clause?.namedBindings &&
          ts.isNamespaceImport(clause.namedBindings)
        ) {
          foreignNamespaces.add(clause.namedBindings.name.text);
        }
        for (const element of named) {
          if (!element.isTypeOnly) foreign.add(element.name.text);
        }
      }
      continue;
    }
    if (clause?.name) {
      (typeOnly ? typeBindings : bindings).set(
        clause.name.text,
        `${blockFile}#default`,
      );
    }
    if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) {
      namespaces.set(clause.namedBindings.name.text, blockFile);
      if (!typeOnly) imported.add(`${blockFile}#*`);
    }
    for (const element of named) {
      (typeOnly || element.isTypeOnly ? typeBindings : bindings).set(
        element.name.text,
        `${blockFile}#${(element.propertyName ?? element.name).text}`,
      );
    }
  }
  bindings.forEach((key) => imported.add(key));

  const hookOf = (callee: ts.Expression): string | null => {
    if (ts.isIdentifier(callee)) return hooks.get(callee.text) ?? null;

    return ts.isPropertyAccessExpression(callee) &&
      HOOKS.includes(callee.name.text)
      ? callee.name.text
      : null;
  };
  const blockOf = (
    expression: ts.Node | undefined,
    maps: Map<string, string>[] = [bindings],
  ): string | null => {
    if (!expression) return null;
    if (ts.isIdentifier(expression)) {
      return maps.map((map) => map.get(expression.text)).find(Boolean) ?? null;
    }
    const [owner, member] = ts.isPropertyAccessExpression(expression)
      ? [expression.expression, expression.name]
      : ts.isQualifiedName(expression)
        ? [expression.left, expression.right]
        : [];

    return owner &&
      member &&
      ts.isIdentifier(owner) &&
      namespaces.has(owner.text)
      ? `${namespaces.get(owner.text)}#${member.text}`
      : null;
  };

  const isForeignBlock = (expression: ts.Node | undefined): boolean => {
    if (!expression) return false;
    if (ts.isIdentifier(expression)) return foreign.has(expression.text);

    return (
      ts.isPropertyAccessExpression(expression) &&
      ts.isIdentifier(expression.expression) &&
      foreignNamespaces.has(expression.expression.text)
    );
  };

  return {
    isForeignBlock,
    bindings,
    typeBindings,
    namespaces,
    imported,
    stylesheets,
    localImports,
    aliased,
    importsBlock,
    hookOf,
    blockOf,
  };
};
