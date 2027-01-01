import { UNIVERSAL_STYLE_KEYS } from "@behivetech/blocks.core/build";
import {
  BOX_PROPERTIES,
  PROPERTY_SPECS,
  type Spec,
} from "../property-specs.js";
import { isImportant } from "./model.js";
import { universalValue } from "../universal-value.js";
import { splitFlexFlow } from "./flex-flow.js";
import { kindOfExpr, toValue, type Expr, type KindName } from "./expr.js";
import { readAtom, readWeb, splitTop, type WebExpr } from "./value-parse.js";

/** One declaration of the stylesheet, with the line it was written on. */
export interface Declaration {
  readonly prop: string;
  readonly value: string;
  readonly line: number;
  readonly file: string;
}

/** What a declaration became: universal properties of the block, or a `web` declaration. */
export type Converted =
  | {
      readonly kind: "style";
      readonly entries: ReadonlyArray<readonly [string, Expr]>;
    }
  | {
      readonly kind: "web";
      readonly key: string;
      readonly value: WebExpr;
      /** Why a property the block has a universal form for is written in `web`; none for a web-only property. */
      readonly reason?: string;
    };

const KINDS_OF: Readonly<Record<Spec["kind"], readonly KindName[]>> = {
  length: ["length"],
  color: ["color"],
  number: ["number"],
  keyword: [],
  weight: ["weight"],
  letterSpacing: ["tracking"],
  font: ["font"],
  shadow: ["shadow"],
  transform: [],
  border: [],
};

const camel = (prop: string): string =>
  prop.startsWith("--") || prop.startsWith("-")
    ? prop
    : prop.replace(/-([a-z])/g, (_match, char: string) => char.toUpperCase());

/** Shorthands the block has longhands for. */
const SHORTHANDS = ["background", "outline", "textDecoration", "flexFlow"];

const isUniversal = (key: string): boolean =>
  (UNIVERSAL_STYLE_KEYS as readonly string[]).includes(key);

/** The universal properties a shorthand or a renamed property stands for, each with the pieces of its value. */
const targets = (
  prop: string,
  atoms: readonly string[],
): ReadonlyArray<readonly [string, readonly string[]]> => {
  let found: ReadonlyArray<readonly [string, readonly string[]]> = [
    [camel(prop), atoms],
  ];

  if (prop === "background" && atoms.length === 1) {
    found = [["backgroundColor", atoms]];
  } else if (prop === "text-decoration" && atoms.length === 1) {
    found = [["textDecorationLine", atoms]];
  } else if (prop === "flex-flow" && splitFlexFlow(atoms)) {
    const flow = splitFlexFlow(atoms);

    found = flow
      ? [
          ["flexDirection", [flow.direction]],
          ["flexWrap", [flow.wrap]],
        ]
      : found;
  } else if (prop === "outline" && atoms.length === 3) {
    found = [
      ["outlineWidth", [atoms[0] ?? ""]],
      ["outlineStyle", [atoms[1] ?? ""]],
      ["outlineColor", [atoms[2] ?? ""]],
    ];
  }

  return found;
};

/** A weight is a string on both platforms: `500` is `"500"`. */
const withWeight = (key: string, expr: Expr): Expr =>
  key === "fontWeight" && expr.k === "lit" && typeof expr.v === "number"
    ? { k: "lit", v: String(expr.v) }
    : expr;

/** The value of one universal property from its pieces, or why the pieces do not fit it. */
const shape = (
  key: string,
  spec: Spec,
  atoms: readonly Expr[],
): Expr | string => {
  const max = Object.hasOwn(BOX_PROPERTIES, key) ? BOX_PROPERTIES[key] : 1;
  let shaped: Expr | string;

  if (spec.kind === "border") {
    shaped =
      atoms.length === 3
        ? { k: "list", items: atoms }
        : "a border is a width, a style and a color";
  } else if (atoms.length === 1 && atoms[0]) {
    shaped = withWeight(key, atoms[0]);
  } else if (max !== undefined && atoms.length > 1 && atoms.length <= max) {
    shaped = { k: "list", items: atoms };
  } else {
    shaped = `${atoms.length} values do not fit ${key}`;
  }

  return shaped;
};

/** Whether every token in `expr` has a kind `spec` takes (the builder does not check it, the types do). */
const tokenFits = (spec: Spec, key: string, expr: Expr): boolean => {
  const items = expr.k === "list" ? expr.items : [expr];
  const wants = (index: number): readonly KindName[] =>
    spec.kind === "border"
      ? KINDS_OF[["length", "keyword", "color"][index] as Spec["kind"]]
      : KINDS_OF[spec.kind];

  return items.every((item, index) => {
    const kind = kindOfExpr(item);

    return kind === undefined || wants(index).includes(kind);
  });
};

/** One universal property, checked by the builder's own validator; a string is why it is refused. */
const universal = (
  key: string,
  atoms: readonly string[],
  onDrift: (note: string) => void,
): readonly [string, Expr] | string => {
  const spec = Object.hasOwn(PROPERTY_SPECS, key)
    ? PROPERTY_SPECS[key]
    : undefined;
  let result: readonly [string, Expr] | string;

  if (!spec) {
    result = `${key} is not a universal property`;
  } else {
    const shaped = shape(
      key,
      spec,
      atoms.map((atom) => readAtom(atom, onDrift)),
    );

    if (typeof shaped === "string") {
      result = shaped;
    } else if (!tokenFits(spec, key, shaped)) {
      result = `a token of another kind does not fit ${key}`;
    } else {
      try {
        universalValue(key, toValue(shaped), { file: "value", path: key });
        result = [key, shaped];
      } catch (error) {
        result = (error as Error).message.split(": ").slice(2).join(": ");
      }
    }
  }

  return result;
};

/**
 * The validator's reason without its trailing hint (`... is not a universal color (#hex, rgb(), ...)`). A
 * quoted value at the start of the reason (`"var(--x)" is not ...`) may hold parentheses of its own, so only
 * what follows it is cut.
 */
export const withoutHint = (reason: string): string => {
  const end = reason.startsWith('"') ? reason.indexOf('" ', 1) + 1 : 0;

  return `${reason.slice(0, end)}${reason.slice(end).replace(/\s*\(.*$/, "")}`;
};

/**
 * Converts a declaration: to the universal properties of the block when the builder's validator accepts the
 * value (a shorthand such as `outline` or `background` becomes its longhands), else to a `web` declaration
 * that keeps the text. A property the block cannot say at all (`cursor`, `transition`) goes to `web` without
 * a reason; one it can say but not with this value goes with the validator's reason.
 *
 * @param declaration The declaration as the stylesheet compiled to.
 * @param onDrift Called with a note when a literal fallback of a token is not the token's own value.
 */
export const convertDeclaration = (
  declaration: Declaration,
  onDrift: (note: string) => void,
): Converted => {
  const { prop, value } = declaration;
  const atoms = splitTop(value, /\s/);
  const results = isImportant(value)
    ? ["!important has no block form"]
    : targets(prop, atoms).map(([key, pieces]) =>
        universal(key, pieces, onDrift),
      );
  const failure = results.find((result) => typeof result === "string");
  let converted: Converted;

  if (failure === undefined) {
    converted = {
      kind: "style",
      entries: results as Array<readonly [string, Expr]>,
    };
  } else {
    const key = camel(prop);

    converted = {
      kind: "web",
      key,
      value: readWeb(value, onDrift),
      reason:
        isUniversal(key) || SHORTHANDS.includes(key)
          ? withoutHint(failure as string)
          : undefined,
    };
  }

  return converted;
};

/** A declaration as `web` text whatever its property. */
export const asWeb = (
  declaration: Declaration,
  onDrift: (note: string) => void,
): { key: string; value: WebExpr } => ({
  key: camel(declaration.prop),
  value: readWeb(declaration.value, onDrift),
});
