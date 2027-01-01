import ts from "typescript";
import type { ClassNameCall } from "./component.js";
import { toKey } from "./to-key.js";
import { templateKeys, variantKeysOf } from "./template-keys.js";

interface Edit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** The result of rewriting a component: the new text, or the reasons it was left alone. */
export interface Rewritten {
  readonly text?: string;
  readonly problems: readonly string[];
  readonly notes: readonly string[];
}

const lineOf = (node: ts.Node): number =>
  node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1;

const apply = (text: string, edits: readonly Edit[]): string =>
  [...edits]
    .sort((a, b) => b.start - a.start)
    .reduce(
      (out, edit) =>
        `${out.slice(0, edit.start)}${edit.text}${out.slice(edit.end)}`,
      text,
    );

/** The key a numbered modifier starts with (`grid-2-cols` is `grid_2Cols`), spelled as the stylesheet's class is read; the number follows after an underscore. */
const numberedKey = (prefix: string): string | undefined =>
  toKey(`${prefix}-0`)?.replace(/_0$/, "");

/** The modifiers of the call as `useBlock` takes them, and the lookup constants that text needs. */
const variantsText = (
  call: ClassNameCall,
  problems: string[],
  notes: string[],
): { text: string; lookups: Map<string, string> } => {
  const { modifiers } = call;
  const lookups = new Map<string, string>();
  const templates = templateKeys(call);
  let text = "{}";

  if (modifiers && ts.isObjectLiteralExpression(modifiers)) {
    text = `{ ${modifiers.properties
      .map((property) => {
        let written = property.getText();
        const name = property.name;

        if (name && ts.isComputedPropertyName(name)) {
          const template = templates.find((key) => key.property === property);
          const table = template ? variantKeysOf(template) : undefined;

          if (
            template &&
            table &&
            template.values &&
            table.size === template.values.length &&
            ts.isPropertyAssignment(property)
          ) {
            const constant = `${template.prefix.toUpperCase().replace(/-/g, "_")}_KEYS`;

            lookups.set(
              constant,
              `const ${constant} = { ${[...table]
                .map(
                  ([value, variant]) =>
                    `${JSON.stringify(value)}: ${JSON.stringify(variant)}`,
                )
                .join(", ")} } as const;`,
            );
            written = `[${constant}[${template.expression.getText()}]]: ${property.initializer.getText()}`;
          } else if (
            template?.numeric &&
            numberedKey(template.prefix) &&
            ts.isPropertyAssignment(property)
          ) {
            // a numbered modifier: `span-${n}` is the variant `span_${n}`, which `toKebab` writes back as `span-N`
            written = `[\`${numberedKey(template.prefix)}_\${${template.expression.getText()}}\`]: ${property.initializer.getText()}`;
          } else if (ts.isIdentifier(name.expression)) {
            notes.push(
              `line ${lineOf(property)}: the modifier key ${name.getText()} is named by a value: each value must be the camelCase name of a variant of the block (resolveBlock skips a key that is not one, and the type checker does not hold the key to the block's variants); check the values it takes`,
            );
          } else {
            problems.push(
              `line ${lineOf(property)}: the modifier key ${name.getText()} is built at run time and the values it takes are not all known (the type is not a union of string literals, it can be undefined, or a value has no camelCase variant name); write it as a lookup to the block's variant names (resolveBlock skips a key that is not one)`,
            );
          }
        } else if (
          ts.isPropertyAssignment(property) &&
          ts.isStringLiteral(property.name)
        ) {
          const key = toKey(property.name.text);
          const value = property.initializer.getText();

          if (key) {
            written = key === value ? key : `${key}: ${value}`;
          } else {
            problems.push(
              `line ${lineOf(property)}: the modifier "${property.name.text}" has no camelCase variant name`,
            );
          }
        }

        return written;
      })
      .join(", ")} }`;
  } else if (modifiers) {
    text = modifiers.getText();
    notes.push(
      `line ${lineOf(modifiers)}: the modifiers are not an object written in the call; its keys must be the camelCase names of the block's variants`,
    );
  }

  return { text, lookups };
};

const isReference = (node: ts.Identifier): boolean => {
  const { parent } = node;

  return !(
    (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
    (ts.isPropertyAssignment(parent) && parent.name === node) ||
    ts.isBindingElement(parent)
  );
};

const rewriteAttributes = (
  file: ts.SourceFile,
  call: ClassNameCall,
  styles: string | undefined,
  edits: Edit[],
  problems: string[],
): void => {
  const names = new Set(
    [call.rootName, call.childName, styles, "getClassName"].filter(Boolean),
  );

  const visit = (node: ts.Node): void => {
    if (node === call.statement || ts.isImportDeclaration(node)) {
      return;
    }
    if (
      ts.isJsxAttribute(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === "className" &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression
    ) {
      const { expression } = node.initializer;
      const child =
        ts.isCallExpression(expression) &&
        ts.isIdentifier(expression.expression) &&
        expression.expression.text === call.childName &&
        expression.arguments.length === 1 &&
        expression.arguments[0] &&
        ts.isStringLiteral(expression.arguments[0])
          ? expression.arguments[0]
          : undefined;
      const childKey = child ? toKey(child.text) : undefined;

      if (ts.isIdentifier(expression) && expression.text === call.rootName) {
        edits.push({
          start: node.getStart(),
          end: node.getEnd(),
          text: "{...rootProps}",
        });

        return;
      }
      if (child && childKey) {
        edits.push({
          start: node.getStart(),
          end: node.getEnd(),
          text: `{...childProps("${childKey}")}`,
        });

        return;
      }
      if (child) {
        problems.push(
          `line ${lineOf(node)}: the child "${child.text}" has no camelCase name in the block`,
        );

        return;
      }
    }
    if (ts.isIdentifier(node) && names.has(node.text) && isReference(node)) {
      problems.push(
        `line ${lineOf(node)}: \`${node.text}\` is used other than as className={...} on an element, which has no block form`,
      );
    }
    ts.forEachChild(node, visit);
  };

  visit(file);
};

/** The import of the converted stylesheet itself (`./<base>.module.scss`), and the name it is bound to. */
const stylesheetImport = (
  file: ts.SourceFile,
  base: string,
): { statement?: ts.ImportDeclaration; binding?: string } => {
  const statement = file.statements
    .filter(ts.isImportDeclaration)
    .find(
      (candidate) =>
        ts.isStringLiteral(candidate.moduleSpecifier) &&
        candidate.moduleSpecifier.text.replace(/^\.\//, "") ===
          `${base}.module.scss`,
    );
  const clause = statement?.importClause;
  const namespace =
    clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)
      ? clause.namedBindings.name.text
      : undefined;

  return { statement, binding: clause?.name?.text ?? namespace };
};

const rewriteImports = (
  file: ts.SourceFile,
  base: string,
  exportName: string,
  hook: string,
  edits: Edit[],
  problems: string[],
): void => {
  const imports = file.statements.filter(ts.isImportDeclaration);
  const scss = stylesheetImport(file, base).statement;

  if (scss) {
    edits.push({
      start: scss.getStart(),
      end: scss.getEnd(),
      text: `import "./${base}.block.css";\nimport { ${hook}, type StylesFor } from "@behivetech/blocks.core";\nimport { ${exportName} } from "./${base}.block.web";`,
    });
  } else {
    problems.push(`the component does not import ./${base}.module.scss`);
  }
  imports.forEach((statement) => {
    const bindings = statement.importClause?.namedBindings;

    if (
      bindings &&
      ts.isNamedImports(bindings) &&
      bindings.elements.some((element) => element.name.text === "getClassName")
    ) {
      const rest = bindings.elements.filter(
        (element) => element.name.text !== "getClassName",
      );
      const text =
        rest.length && ts.isStringLiteral(statement.moduleSpecifier)
          ? `import { ${rest.map((element) => element.getText()).join(", ")} } from ${statement.moduleSpecifier.getText()};`
          : "";

      edits.push({
        start: statement.getStart(),
        end: statement.getEnd(),
        text,
      });
    }
  });
};

/** The function a statement is written in: the component. */
const enclosingFunction = (
  node: ts.Node,
): ts.SignatureDeclaration | undefined => {
  let at: ts.Node | undefined = node.parent;

  while (
    at &&
    !ts.isArrowFunction(at) &&
    !ts.isFunctionDeclaration(at) &&
    !ts.isFunctionExpression(at)
  ) {
    at = at.parent;
  }

  return at;
};

/**
 * Makes the component accept the `styles` override (#572): `styles` is taken out of the props, so it never
 * reaches the DOM through `...rest`, and typed as `StylesFor<typeof block>` in the props interface. A
 * component whose props are not a destructured parameter typed by an interface of the file is left alone.
 */
const rewriteStylesProp = (
  file: ts.SourceFile,
  call: ClassNameCall,
  exportName: string,
  edits: Edit[],
  problems: string[],
): void => {
  const fn = enclosingFunction(call.statement);
  const param = fn?.parameters[0];
  const pattern =
    param && ts.isObjectBindingPattern(param.name) ? param.name : undefined;
  const typeName =
    param?.type &&
    ts.isTypeReferenceNode(param.type) &&
    ts.isIdentifier(param.type.typeName)
      ? param.type.typeName.text
      : undefined;
  const props = file.statements.find(
    (statement): statement is ts.InterfaceDeclaration =>
      ts.isInterfaceDeclaration(statement) && statement.name.text === typeName,
  );
  const last = props?.members[props.members.length - 1];

  if (!pattern || !props || !last) {
    problems.push(
      "the props are not a destructured parameter typed by an interface written in the file, so the `styles` prop cannot be added; add `styles?: StylesFor<typeof block>` to them by hand and pass it to useBlock",
    );

    return;
  }

  const elements = pattern.elements;
  const rest = elements.find((element) => element.dotDotDotToken);
  const before = rest ? elements[elements.indexOf(rest) - 1] : undefined;
  const separator =
    rest && before ? file.text.slice(before.getEnd(), rest.getStart()) : ", ";
  const indent = file.text
    .slice(file.text.lastIndexOf("\n", last.getStart()) + 1, last.getStart())
    .replace(/\S.*$/, "");

  edits.push(
    rest
      ? {
          start: rest.getStart(),
          end: rest.getStart(),
          text: `styles${separator}`,
        }
      : {
          start:
            pattern.elements[elements.length - 1]?.getEnd() ??
            pattern.getStart() + 1,
          end:
            pattern.elements[elements.length - 1]?.getEnd() ??
            pattern.getStart() + 1,
          text: elements.length ? ", styles" : "styles",
        },
    {
      start: last.getEnd(),
      end: last.getEnd(),
      text: `\n\n${indent}/** An override block made with \`defineBlock\`, typed to this component's children and variants; it wins over the block's own styles. */\n${indent}styles?: StylesFor<typeof ${exportName}>;`,
    },
  );
};

/**
 * Rewrites a component to use its block: `getClassName` becomes `useBlock` with the same variants, each
 * `className={rootClass}` and `className={getChildClass("x")}` becomes the spread of the props, and the
 * stylesheet import becomes the block's. Every other attribute is left as it is, so the rendered markup and
 * the component's spec do not change. A component that uses the classes in any other way is not rewritten.
 *
 * @param call The `getClassName` call to replace.
 * @param base The file name stem, `button` for `button.tsx`.
 * @param exportName The name the block is exported under.
 */
export const rewriteComponent = (
  call: ClassNameCall,
  base: string,
  exportName: string,
): Rewritten => {
  const file = call.statement.getSourceFile();
  const edits: Edit[] = [];
  const problems: string[] = [];
  const notes: string[] = [];
  const options =
    call.className === undefined
      ? ", { styles }"
      : call.className === "className"
        ? ", { className, styles }"
        : `, { className: ${call.className}, styles }`;
  // a hook cannot run in an async component (a server component that awaits): `resolveBlock` is the same call as
  // a plain function, and its result is an object, not a pair
  const component = enclosingFunction(call.statement);
  const asyncComponent =
    component !== undefined &&
    ts.canHaveModifiers(component) &&
    (ts.getModifiers(component) ?? []).some(
      (modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword,
    );
  const hook = asyncComponent ? "resolveBlock" : "useBlock";
  const bound = asyncComponent
    ? `{ ${[call.rootName || !call.childName ? "root: rootProps" : "", call.childName ? "child: childProps" : ""].filter(Boolean).join(", ")} }`
    : call.childName
      ? `[${call.rootName ? "rootProps" : ""}, childProps]`
      : "[rootProps]";

  const modifiers = variantsText(call, problems, notes);

  edits.push({
    start: call.statement.getStart(),
    end: call.statement.getEnd(),
    text: `const ${bound} = ${hook}(${exportName}, ${modifiers.text}${options});`,
  });
  if (modifiers.lookups.size > 0) {
    const top = file.statements.find(
      (statement) =>
        statement.pos <= call.statement.pos &&
        call.statement.end <= statement.end,
    );

    const at = (top ?? call.statement).getFullStart();

    edits.push({
      start: at,
      end: at,
      text: `\n\n${[...modifiers.lookups.values()].join("\n")}`,
    });
  }
  rewriteAttributes(
    file,
    call,
    stylesheetImport(file, base).binding,
    edits,
    problems,
  );
  rewriteImports(file, base, exportName, hook, edits, problems);
  rewriteStylesProp(file, call, exportName, edits, problems);

  return {
    text: problems.length ? undefined : apply(file.text, edits),
    problems,
    notes,
  };
};
