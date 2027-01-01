// Reading a component file: what it does with the blocks of its folder. See
// conventions.ts for the conventions.

import ts from "typescript";
import { readImports, type AliasedImport } from "./imports.ts";
import {
  CHILD_TYPES,
  VARIANT_TYPES,
  isCallTo,
  isReference,
  isString,
  lineOf,
  parse,
  plainKey,
  walk,
} from "./syntax.ts";
import {
  builtObjects,
  isCallOnOwnStyle,
  readLocals,
  type OwnNames,
} from "./style-spread.ts";
import { readVariants, trackUses, type Use } from "./uses.ts";

/**
 * Whether the options argument of `useBlock` carries `styles`: a property of that name (`{ className,
 * styles }`) or a spread. An argument that is not an object literal (a variable) is not judged.
 */
const passesStyles = (options: ts.Expression | undefined): boolean => {
  if (!options) return false;
  if (!ts.isObjectLiteralExpression(options)) return true;

  return options.properties.some(
    (property) =>
      ts.isSpreadAssignment(property) || plainKey(property.name) === "styles",
  );
};

/**
 * Whether a node sits inside a function that takes parameters: a component has props to take `styles` from, but a
 * call at the top of a module, or in a function with no parameters, has nothing to pass.
 */
const insideFunctionWithProps = (node: ts.Node): boolean => {
  let parent: ts.Node | undefined = node.parent;

  while (parent && !ts.isFunctionLike(parent)) {
    parent = parent.parent;
  }

  return (
    parent !== undefined &&
    ts.isFunctionLike(parent) &&
    parent.parameters.length > 0
  );
};

/**
 * What a source file does with the blocks of its folder. `uses`, `imported`, `passedOn`, `variantTypes` and
 * `childTypes` are keyed `<block file>#<export name>` (`<block file>#*` for a namespace).
 */
export interface SourceReading {
  readonly uses: Map<string, Use>;
  readonly imported: Set<string>;
  readonly importsBlock: boolean;
  readonly passedOn: Set<string>;
  readonly variantTypes: Set<string>;
  readonly childTypes: Set<string>;
  readonly aliased: AliasedImport[];
  readonly attributes: { line: number; name: string }[];
  /** The `useBlock` and `resolveBlock` calls that do not pass the component's `styles` on. */
  readonly withoutStyles: { line: number; hook: string }[];
  readonly stylesheets: { line: number; specifier: string }[];
  /** The lines of `defineBlock` calls in this file. */
  readonly definitions: number[];
  readonly localImports: string[];
}

/**
 * Reads one source file.
 *
 * @param name File name.
 * @param source Its text.
 * @param blockFileOf The block file of the folder an import specifier names, or null.
 */
export const readSourceFile = (
  name: string,
  source: string,
  blockFileOf: (specifier: string) => string | null,
): SourceReading => {
  const file = parse(name, source);
  const {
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
    isForeignBlock,
  } = readImports(file, blockFileOf);
  const {
    uses,
    useOf,
    follow,
    readChildCall,
    opaque,
    childFunctions,
    tuples,
    results,
  } = trackUses();
  const passedOn = new Set<string>();
  // `VariantsOf<typeof card>`, `ChildNames<typeof card>`: every name of the block
  const variantTypes = new Set<string>();
  const childTypes = new Set<string>();
  const given = new Set<ts.Node | undefined>(); // the nodes that hand a block to a hook
  const locals = readLocals(file);
  const isNativeFile = /\.native\.tsx?$/.test(name);
  // the names `const [rootProps, childProps] = useBlock(…)` binds: a native file may flatten their `style`
  const own: OwnNames = { roots: new Set(), childFns: new Set() };

  walk(file, (node) => {
    if (!ts.isVariableDeclaration(node)) return;
    const init = node.initializer;

    if (
      init &&
      ts.isCallExpression(init) &&
      hookOf(init.expression) === "useBlock" &&
      ts.isArrayBindingPattern(node.name)
    ) {
      const [first, second] = node.name.elements;

      if (first && ts.isBindingElement(first) && ts.isIdentifier(first.name)) {
        own.roots.add(first.name.text);
      }
      if (
        second &&
        ts.isBindingElement(second) &&
        ts.isIdentifier(second.name)
      ) {
        own.childFns.add(second.name.text);
      }
    }
  });
  const attributes: SourceReading["attributes"] = [];
  const withoutStyles: SourceReading["withoutStyles"] = [];
  const definitions: number[] = [];

  walk(file, (node) => {
    if (isCallTo(node, ["defineBlock"])) definitions.push(lineOf(node));
    if (
      ts.isJsxAttribute(node) &&
      ts.isIdentifier(node.name) &&
      (node.name.text === "className" ||
        (node.name.text === "style" && !isString(node.initializer)))
    ) {
      attributes.push({ line: lineOf(node), name: node.name.text });
    }
    if (ts.isJsxSpreadAttribute(node)) {
      // `{...{ style }}`, and the same object built in a variable or returned by a helper of this file. A native
      // file may also set `style` to a call on the props' own (`StyleSheet.flatten(rootProps.style)`): Svg takes a
      // flat style, so it spreads `{ ...rootProps, style: flat(rootProps.style) }`, which is the block's own style.
      const built = builtObjects(node.expression, locals);

      for (const literal of built) {
        for (const property of literal.properties) {
          const key = ts.isSpreadAssignment(property)
            ? null
            : plainKey(property.name);
          const value = ts.isPropertyAssignment(property)
            ? property.initializer
            : undefined;
          const ownStyle =
            isNativeFile &&
            key === "style" &&
            isCallOnOwnStyle(value, own, locals);

          if (
            key === "className" ||
            (key === "style" && !isString(value) && !ownStyle)
          ) {
            attributes.push({ line: lineOf(property), name: key });
          }
        }
      }
    }
    if (
      ts.isTypeReferenceNode(node) &&
      node.typeArguments?.[0] &&
      ts.isTypeQueryNode(node.typeArguments[0])
    ) {
      const type = (
        ts.isQualifiedName(node.typeName) ? node.typeName.right : node.typeName
      ).text;
      const key = blockOf(node.typeArguments[0].exprName, [
        bindings,
        typeBindings,
      ]);

      if (key && VARIANT_TYPES.includes(type)) variantTypes.add(key);
      if (key && CHILD_TYPES.includes(type)) childTypes.add(key);
    }
    if (!ts.isCallExpression(node)) return;
    const hook = hookOf(node.expression);
    const key = hook ? blockOf(node.arguments[0]) : null;
    // `useBlock` and `resolveBlock` take the same options as their third argument; `resolveBlock` also runs at
    // the top of a module, or in a helper with no props (class names for a library's options), where there is
    // no component to take `styles` from. A call of either kind, on a block of this folder or of another, owes it.
    const owesStyles =
      Boolean(hook) &&
      !passesStyles(node.arguments[2]) &&
      (hook === "useBlock" || insideFunctionWithProps(node));

    if (hook && !key && isForeignBlock(node.arguments[0])) {
      // a block of another folder: its names are checked in its own folder, but this component still owes `styles`
      if (owesStyles) withoutStyles.push({ line: lineOf(node), hook });

      return;
    }
    if (!key) return;
    given.add(node.arguments[0]);
    if (owesStyles)
      withoutStyles.push({ line: lineOf(node), hook: hook as string });
    readVariants(node.arguments[1], useOf(key));
    follow(node, [key], hook as string);
  });

  // The names a whole result was bound to: follow each place they are read.
  walk(file, (node) => {
    if (!ts.isIdentifier(node) || !isReference(node)) return;
    const tupleKeys = tuples.get(node.text);
    const resultKeys = results.get(node.text);

    if (tupleKeys) follow(node, tupleKeys, "useBlock");
    if (resultKeys) follow(node, resultKeys, "resolveBlock");
  });

  // Where the functions that give a child's props are called, and with what;
  // and a block that goes anywhere but into a hook.
  walk(file, (node) => {
    if (!ts.isIdentifier(node) || !isReference(node)) return;
    const parent = node.parent;

    const keys = childFunctions.get(node.text);

    if (keys) {
      if (ts.isCallExpression(parent) && parent.expression === node) {
        readChildCall(parent, keys);
      } else {
        // handed to something else, which may call it with any name
        opaque(keys);
      }
    }
    if (ts.isTypeQueryNode(parent) || ts.isQualifiedName(parent)) return;
    const bound = bindings.get(node.text);

    if (bound && !given.has(node)) passedOn.add(bound);
    if (
      namespaces.has(node.text) &&
      imported.has(`${namespaces.get(node.text)}#*`)
    ) {
      const member =
        ts.isPropertyAccessExpression(parent) && parent.expression === node
          ? parent
          : null;

      if (!member) passedOn.add(`${namespaces.get(node.text)}#*`);
      else if (!given.has(member)) {
        const memberKey = blockOf(member);

        if (memberKey) passedOn.add(memberKey);
      }
    }
  });

  return {
    uses,
    imported,
    importsBlock,
    passedOn,
    variantTypes,
    childTypes,
    aliased,
    attributes,
    withoutStyles,
    stylesheets,
    definitions,
    localImports,
  };
};
