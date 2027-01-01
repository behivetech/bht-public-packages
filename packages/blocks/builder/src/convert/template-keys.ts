import ts from "typescript";
import type { ClassNameCall } from "./component.js";
import { toKey } from "./to-key.js";

/** A modifier key written `` [`prefix-${expression}`]: value `` and the values the expression can take. */
export interface TemplateKey {
  readonly property: ts.PropertyAssignment;
  readonly prefix: string;
  readonly expression: ts.Expression;
  /** Every value the expression's type allows, or `undefined` when the type is not a union of string literals. */
  readonly values: readonly string[] | undefined;
  /** Whether the expression is a number: the key is then the prefix, an underscore and the number (`span-${n}` is `span_${n}`, #580). */
  readonly numeric: boolean;
}

const PREFIX = /^([a-z0-9]+(?:-[a-z0-9]+)*)-$/;

const OPTIONS: ts.CompilerOptions = {
  noEmit: true,
  noLib: true,
  strict: true,
  skipLibCheck: true,
  types: [],
  jsx: ts.JsxEmit.Preserve,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
};

const sameRange = (node: ts.Node, expression: ts.Expression): boolean =>
  node.getStart() === expression.getStart() &&
  node.getEnd() === expression.getEnd();

const find = (
  node: ts.Node,
  expression: ts.Expression,
): ts.Node | undefined => {
  let found: ts.Node | undefined = sameRange(node, expression)
    ? node
    : undefined;

  if (!found && node.pos <= expression.pos && expression.end <= node.end) {
    ts.forEachChild(node, (child) => {
      found = found ?? find(child, expression);
    });
  }

  return found;
};

/** The string literals a type is made of, or `undefined` when it is anything else (`string`, a number, `undefined` of an optional prop, an unresolved import). */
const literalsOf = (type: ts.Type): string[] | undefined => {
  const parts = type.isUnion() ? type.types : [type];
  const values: string[] = [];
  let known = true;

  parts.forEach((part) => {
    if (part.isStringLiteral()) {
      values.push(part.value);
    } else {
      // undefined and null count too: `TONE_KEYS[tone]` of an optional prop is a type error and "undefined" at run time
      known = false;
    }
  });

  return known && values.length > 0 ? values : undefined;
};

/** Whether a type is a number or a union of number literals. */
const isNumeric = (type: ts.Type): boolean =>
  (type.isUnion() ? type.types : [type]).every(
    (part) =>
      (part.flags & (ts.TypeFlags.Number | ts.TypeFlags.NumberLiteral)) !== 0,
  );

/** The compiler's view of one parsed file: the copy of it the program holds, and the checker that types it. */
interface Typed {
  readonly file: ts.SourceFile | undefined;
  readonly checker: ts.TypeChecker;
}

/**
 * One program for each parsed file, built the first time a type is asked of it and kept while the file is: the
 * keys of a call all sit in one file, and a program resolves that file's imports from disk, which is the slow part.
 */
const PROGRAMS = new WeakMap<ts.SourceFile, Typed>();

/** The program of the file a call is in, read from its text (its imports resolve when it is on disk). */
const typedOf = (source: ts.SourceFile): Typed => {
  let typed = PROGRAMS.get(source);

  if (!typed) {
    const host = ts.createCompilerHost(OPTIONS);
    const { getSourceFile, fileExists, readFile } = host;

    host.getSourceFile = (name, ...rest) =>
      name === source.fileName
        ? ts.createSourceFile(
            name,
            source.text,
            ts.ScriptTarget.ESNext,
            true,
            ts.ScriptKind.TSX,
          )
        : getSourceFile.call(host, name, ...rest);
    host.fileExists = (name) =>
      name === source.fileName || fileExists.call(host, name);
    host.readFile = (name) =>
      name === source.fileName ? source.text : readFile.call(host, name);
    const program = ts.createProgram([source.fileName], OPTIONS, host);

    typed = {
      file: program.getSourceFile(source.fileName),
      checker: program.getTypeChecker(),
    };
    PROGRAMS.set(source, typed);
  }

  return typed;
};

/** The type of `expression`, read with the compiler from the file the call is in. */
const typeOf = (expression: ts.Expression): ts.Type | undefined => {
  const { file, checker } = typedOf(expression.getSourceFile());
  const node = file ? find(file, expression) : undefined;

  return node ? checker.getTypeAtLocation(node) : undefined;
};

/** The template key a property of the modifiers object is: a template with one expression after a kebab prefix. */
const templateKeyOf = (
  property: ts.ObjectLiteralElementLike,
): TemplateKey | undefined => {
  const name = property.name;
  let key: TemplateKey | undefined;

  if (
    ts.isPropertyAssignment(property) &&
    name &&
    ts.isComputedPropertyName(name) &&
    ts.isTemplateExpression(name.expression)
  ) {
    const { head, templateSpans } = name.expression;
    const [span, ...more] = templateSpans;
    const prefix = PREFIX.exec(head.text)?.[1];

    if (prefix && span && more.length === 0 && span.literal.text === "") {
      const type = typeOf(span.expression);

      key = {
        property,
        prefix,
        expression: span.expression,
        values: type ? literalsOf(type) : undefined,
        numeric: type ? isNumeric(type) : false,
      };
    }
  }

  return key;
};

/** The properties of the modifiers object of a call, when it is written in the call. */
const modifierProperties = (
  call: ClassNameCall,
): readonly ts.ObjectLiteralElementLike[] =>
  call.modifiers && ts.isObjectLiteralExpression(call.modifiers)
    ? call.modifiers.properties
    : [];

/** Every modifier key of the call written as a template with one expression after a kebab prefix. */
export const templateKeys = (call: ClassNameCall): TemplateKey[] =>
  modifierProperties(call).flatMap((property) => {
    const key = templateKeyOf(property);

    return key ? [key] : [];
  });

/** The block's variant key for each value of a template key (`toneInfo` for `tone-${"info"}`); a value with no single spelling is dropped. */
export const variantKeysOf = (key: TemplateKey): Map<string, string> =>
  new Map(
    (key.values ?? []).flatMap((value) => {
      const variant = toKey(`${key.prefix}-${value}`);

      return variant ? [[value, variant] as const] : [];
    }),
  );

/** The variant keys a computed key can switch on, or `undefined` when its values are not all known. */
const producedByComputed = (
  property: ts.PropertyAssignment,
  name: ts.ComputedPropertyName,
): string[] | undefined => {
  const template = templateKeyOf(property);
  let values: string[] | undefined;

  if (template) {
    values = template.values
      ? [...variantKeysOf(template).values()]
      : undefined;
  } else if (ts.isIdentifier(name.expression)) {
    const type = typeOf(name.expression);
    const literals = type ? literalsOf(type) : undefined;
    const keys = (literals ?? []).flatMap((value) => {
      const key = toKey(value);

      return key ? [key] : [];
    });

    values = literals && keys.length === literals.length ? keys : undefined;
  }

  return values;
};

/** What one property of the modifiers object can switch on: the variant keys, or `undefined` when that is not known. */
const producedBy = (
  property: ts.ObjectLiteralElementLike,
): string[] | undefined => {
  const name = property.name;
  let produced: string[] | undefined;

  if (ts.isPropertyAssignment(property) && name) {
    if (ts.isComputedPropertyName(name)) {
      produced = producedByComputed(property, name);
    } else if (ts.isIdentifier(name) || ts.isStringLiteral(name)) {
      const key = ts.isStringLiteral(name) ? toKey(name.text) : name.text;

      produced = key ? [key] : undefined;
    }
  } else if (ts.isShorthandPropertyAssignment(property)) {
    produced = [property.name.text];
  }

  return produced;
};

/**
 * The groups of variants that one modifier key of the call picks between: `{ [variant]: true }` or
 * `` { [`tone-${tone}`]: true } `` has one class for each value of the prop and never two. A group is exclusive
 * (a rule of one variant never meets a rule of another) only when no other entry of the object, a computed key, a
 * literal one or a spread, can switch on any of its variants: with another key that can, two of them may be on
 * together. A key whose values are not all known (the type is not a union of string literals) makes no group and
 * leaves every other group open to it.
 */
export const exclusiveGroups = (call: ClassNameCall): string[][] => {
  const properties = modifierProperties(call);
  // one walk: what each entry can switch on, each key's type read once from the file's one program
  const produced = properties.map((property) =>
    ts.isSpreadAssignment(property) ? undefined : producedBy(property),
  );

  return properties.flatMap((property, at) => {
    const own = produced[at];
    const computed =
      ts.isPropertyAssignment(property) &&
      ts.isComputedPropertyName(property.name);
    const exclusive =
      computed &&
      own !== undefined &&
      own.length > 1 &&
      produced.every(
        (other, index) =>
          index === at ||
          (other !== undefined && other.every((key) => !own.includes(key))),
      );

    return exclusive && own ? [own] : [];
  });
};
