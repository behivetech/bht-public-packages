// Reading a `*.block.ts` file: the blocks it declares, and whether each
// definition is written in place. See conventions.ts for the conventions.

import ts from "typescript";
// The reserved keys (contract 3.1), from the block runtime's own source: a path
// into the sibling package, because this file is loaded from source with no build
// (the repository's `pnpm check:blocks`) and tsup bundles it into the builder's
// dist. Node reads it as it is: keys whose value is a set of named definitions,
// and keys whose value is one object. Every other key is a style property.
import {
  LIST_VALUED_KEYS,
  NAMED_SET_KEYS,
  OBJECT_VALUED_KEYS,
} from "../../../core/src/reserved-keys.ts";
import { webKeysOf, type WebKey } from "./selector-keys.ts";
import {
  BLOCK_IMPORT,
  hasExport,
  isCallTo,
  lineOf,
  parse,
  plainKey,
  walk,
  type Problem,
} from "./syntax.ts";

/** Why a key is not a plain one: a number is not computed, it is just not a name. */
const notPlain = (name: ts.PropertyName, word: string): string =>
  ts.isNumericLiteral(name)
    ? `"${name.text}" is a number, and a ${word} is a word`
    : `"${name.getText()}" is a computed ${word}`;

/** Problems in one definition object: anything not written in place. */
const checkDefinition = (
  object: ts.ObjectLiteralExpression,
  problems: Problem[],
): void => {
  const outside = (node: ts.Node, what: string): number =>
    problems.push({
      line: lineOf(node),
      rule: "definition-outside-call",
      message: `${what}; write the definition in place, inside defineBlock(...)`,
    });

  const literal = (
    property: ts.ObjectLiteralElementLike,
    what: string,
  ): ts.ObjectLiteralExpression | null => {
    const value = ts.isPropertyAssignment(property)
      ? property.initializer
      : null;

    if (value && ts.isObjectLiteralExpression(value)) return value;
    outside(property, `${what} is not an object written in place`);

    return null;
  };

  // `loose`: inside `a11y`, `web` and `native`, where keys are not ours to
  // read (a selector, a native property); only a spread is refused there.
  const node = (current: ts.ObjectLiteralExpression, loose: boolean): void => {
    for (const property of current.properties) {
      if (ts.isSpreadAssignment(property)) {
        outside(property, `"...${property.expression.getText()}" is a spread`);
        continue;
      }
      const key = plainKey(property.name);

      if (key === null) {
        outside(property, notPlain(property.name, "key"));
        continue;
      }
      if (!loose && NAMED_SET_KEYS.includes(key)) {
        const set = literal(property, `"${key}"`);

        for (const entry of set?.properties ?? []) {
          if (ts.isSpreadAssignment(entry)) {
            outside(entry, `"...${entry.expression.getText()}" is a spread`);
            continue;
          }
          const name = plainKey(entry.name);

          if (name === null) {
            outside(entry, notPlain(entry.name, "name"));
            continue;
          }
          const definition = literal(entry, `"${key}.${name}"`);

          if (definition) node(definition, false);
        }
        continue;
      }
      if (!loose && LIST_VALUED_KEYS.includes(key)) {
        const list =
          ts.isPropertyAssignment(property) &&
          ts.isArrayLiteralExpression(property.initializer)
            ? property.initializer
            : null;

        if (list === null) {
          outside(property, `"${key}" is not a list written in place`);
          continue;
        }
        for (const entry of list.elements) {
          if (ts.isObjectLiteralExpression(entry)) node(entry, true);
          else
            outside(
              entry,
              `an entry of "${key}" is not an object written in place`,
            );
        }
        continue;
      }
      if (!loose && OBJECT_VALUED_KEYS.includes(key)) {
        const value = literal(property, `"${key}"`);

        if (value) node(value, true);
        continue;
      }
      if (
        ts.isPropertyAssignment(property) &&
        ts.isObjectLiteralExpression(property.initializer)
      ) {
        node(property.initializer, true);
      }
    }
  };

  node(object, false);
};

/** A child or a variant a block declares, with its line. */
export interface NamedEntry {
  readonly name: string;
  readonly line: number;
}

/** One `inside` entry of a definition: where it is, and what its `block` names. */
export interface InsideEntry {
  readonly line: number;
  /** `inside[0]` with the variant it names, for a message that names the entry. */
  readonly name: string;
  /** The module the `block` identifier is imported from as a value, `null` when it is anything else. */
  readonly specifier: string | null;
}

/** The module each name of a file is imported from as a value (a default or a named import, never a type or a namespace). */
const valueImports = (file: ts.SourceFile): Map<string, string> => {
  const found = new Map<string, string>();

  for (const statement of file.statements) {
    const clause = ts.isImportDeclaration(statement)
      ? statement.importClause
      : undefined;

    if (!clause || clause.isTypeOnly) continue;
    if (
      !ts.isStringLiteralLike(
        (statement as ts.ImportDeclaration).moduleSpecifier,
      )
    )
      continue;
    const specifier = (
      (statement as ts.ImportDeclaration).moduleSpecifier as ts.StringLiteral
    ).text;

    if (clause.name) found.set(clause.name.text, specifier);
    if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
      for (const element of clause.namedBindings.elements) {
        if (!element.isTypeOnly) found.set(element.name.text, specifier);
      }
    }
  }

  return found;
};

/** Every `inside` entry of a definition, at any depth, with the module its `block` is imported from. */
const insideEntriesOf = (
  file: ts.SourceFile,
  definition: ts.ObjectLiteralExpression,
): InsideEntry[] => {
  const imports = valueImports(file);
  const found: InsideEntry[] = [];
  const visit = (object: ts.ObjectLiteralExpression): void => {
    for (const property of object.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const key = plainKey(property.name);
      const value = property.initializer;

      if (
        key !== null &&
        LIST_VALUED_KEYS.includes(key) &&
        ts.isArrayLiteralExpression(value)
      ) {
        value.elements.forEach((entry, index) => {
          if (!ts.isObjectLiteralExpression(entry)) return;
          const block = entry.properties.find(
            (candidate) => plainKey(candidate.name) === "block",
          );
          const variant = entry.properties.find(
            (candidate) => plainKey(candidate.name) === "variant",
          );
          const named =
            variant &&
            ts.isPropertyAssignment(variant) &&
            ts.isStringLiteralLike(variant.initializer)
              ? ` (variant "${variant.initializer.text}")`
              : "";
          const given =
            block && ts.isPropertyAssignment(block) ? block.initializer : null;

          found.push({
            line: lineOf(block ?? entry),
            name: `${key}[${index}]${named}`,
            specifier:
              given && ts.isIdentifier(given)
                ? (imports.get(given.text) ?? null)
                : null,
          });
        });
      } else if (ts.isObjectLiteralExpression(value)) {
        visit(value);
      }
    }
  };

  visit(definition);

  return found;
};

/** Whether a module specifier can name a hand-written block definition: a path or package that ends in `.block`. */
export const isBlockSpecifier = (specifier: string): boolean =>
  BLOCK_IMPORT.test(specifier) &&
  !/\.block\.(?:web|native)(?:\.[jt]s)?$/.test(specifier);

/** A block a `*.block.ts` file declares. */
export interface DeclaredBlock {
  /** Every name it is exported under: `export const card` and `export default card`. */
  readonly exported: Set<string>;
  readonly root: string;
  readonly line: number;
  children: NamedEntry[];
  variants: NamedEntry[];
  /** The keys of its `web`, at any depth, that a rule reports (selector keys, conditions a `media` key names). */
  webKeys: WebKey[];
  /** Its `inside` entries, at any depth. */
  inside: InsideEntry[];
}

/** The plainly written names in the root's `children` or `variants`, with their lines. */
const namesIn = (
  object: ts.ObjectLiteralExpression,
  set: string,
): NamedEntry[] => {
  const property = object.properties.find(
    (candidate) => plainKey(candidate.name) === set,
  );
  const value =
    property && ts.isPropertyAssignment(property) ? property.initializer : null;

  if (!value || !ts.isObjectLiteralExpression(value)) return [];

  return value.properties
    .filter((entry) => plainKey(entry.name) !== null)
    .map((entry) => ({
      name: plainKey(entry.name) as string,
      line: lineOf(entry),
    }));
};

/** What a `*.block.ts` file declares, and what is wrong with how it is written. */
export interface BlockFileReading {
  readonly blocks: DeclaredBlock[];
  readonly problems: Problem[];
}

export const readBlockFile = (
  name: string,
  source: string,
): BlockFileReading => {
  const file = parse(name, source);
  const problems: Problem[] = [];
  const blocks: DeclaredBlock[] = [];
  // local name → block, for `export { button }` and `export default button`
  const declared = new Map<string, DeclaredBlock>();
  const exports = (node: ts.Node, what: string): number =>
    problems.push({
      line: lineOf(node),
      rule: "block-file-exports",
      message: `${what}; a block file exports blocks made with defineBlock and nothing else`,
    });

  walk(file, (node) => {
    if (!isCallTo(node, ["defineBlock"])) return;
    const [rootName, definition] = node.arguments;
    const block: DeclaredBlock = {
      exported: new Set<string>(),
      root:
        rootName && ts.isStringLiteralLike(rootName)
          ? rootName.text
          : "(block)",
      line: lineOf(node),
      children: [],
      variants: [],
      webKeys: [],
      inside: [],
    };
    const parent = node.parent;

    blocks.push(block);
    if (ts.isExportAssignment(parent)) {
      block.exported.add("default");
    } else if (
      ts.isVariableDeclaration(parent) &&
      ts.isIdentifier(parent.name)
    ) {
      declared.set(parent.name.text, block);
      if (hasExport(parent.parent.parent)) block.exported.add(parent.name.text);
    }
    if (!definition || !ts.isObjectLiteralExpression(definition)) {
      problems.push({
        line: lineOf(definition ?? node),
        rule: "definition-outside-call",
        message: `the definition of ${block.root} is not an object written in the call; write it in place, inside defineBlock(...)`,
      });

      return;
    }
    checkDefinition(definition, problems);
    block.webKeys = webKeysOf(definition);
    block.inside = insideEntriesOf(file, definition);
    block.children = namesIn(definition, "children");
    block.variants = namesIn(definition, "variants");
  });

  for (const statement of file.statements) {
    if (ts.isVariableStatement(statement) && hasExport(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        const value = declaration.initializer;

        if (!value || !isCallTo(value, ["defineBlock"])) {
          exports(
            declaration,
            `"${declaration.name.getText()}" is not the result of a defineBlock(...) call`,
          );
        }
      }
    } else if (
      (ts.isFunctionDeclaration(statement) ||
        ts.isClassDeclaration(statement) ||
        ts.isEnumDeclaration(statement)) &&
      hasExport(statement)
    ) {
      exports(statement, `"${statement.name?.text ?? "default"}" is exported`);
    } else if (ts.isExportAssignment(statement)) {
      const value = statement.expression;
      const block = ts.isIdentifier(value) ? declared.get(value.text) : null;

      if (block) {
        block.exported.add("default");
      } else if (!isCallTo(value, ["defineBlock"])) {
        exports(statement, "the default export is not a block");
      }
    } else if (ts.isExportDeclaration(statement) && !statement.isTypeOnly) {
      if (statement.moduleSpecifier || !statement.exportClause) {
        exports(statement, "it re-exports another module");
        continue;
      }
      const clause = statement.exportClause;

      for (const element of ts.isNamedExports(clause) ? clause.elements : []) {
        if (element.isTypeOnly) continue;
        const block = declared.get((element.propertyName ?? element.name).text);

        if (block) block.exported.add(element.name.text);
        else exports(element, `"${element.name.text}" is not a block`);
      }
    }
  }

  for (const block of blocks) {
    if (block.exported.size === 0) {
      problems.push({
        line: block.line,
        rule: "block-file-exports",
        message: `${block.root} is not exported, so the builder never sees it; write export const <name> = defineBlock(...)`,
      });
    }
  }

  return { blocks, problems };
};
