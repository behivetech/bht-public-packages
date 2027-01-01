import { hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
import { IDENTIFIER, RESERVED, takenByBlockFile } from "./export-name.js";

/**
 * A value of a converted definition, kept as a small tree so it can be checked as the real value (the builder's
 * own validators run on it) and written out as source.
 */
export type Expr =
  | { readonly k: "lit"; readonly v: string | number }
  | { readonly k: "token"; readonly path: readonly string[] }
  | {
      readonly k: "hook";
      readonly name: string;
      readonly fallback: readonly string[];
    }
  | { readonly k: "list"; readonly items: readonly Expr[] };

/** The kinds a token has (core's `TokenKind`), worked out from where it sits in `tokens`. */
export type KindName =
  | "color"
  | "length"
  | "number"
  | "font"
  | "weight"
  | "tracking"
  | "duration"
  | "easing"
  | "shadow";

interface Leaf {
  readonly name: string;
}

const isLeaf = (value: unknown): value is Leaf =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as { name?: unknown }).name === "string";

const collect = (
  node: unknown,
  path: readonly string[],
  into: Map<string, readonly string[]>,
): void => {
  if (isLeaf(node)) {
    into.set(node.name, path);
  } else if (typeof node === "object" && node !== null) {
    Object.entries(node).forEach(([key, child]) =>
      collect(child, [...path, key], into),
    );
  }
};

/** Every design token by its custom property name (`md-sys-color-primary`) to its path in `tokens`. */
export const TOKEN_PATHS: ReadonlyMap<string, readonly string[]> = (() => {
  const found = new Map<string, readonly string[]>();

  collect(tokens, [], found);

  return found;
})();

const LAST_SEGMENT_KINDS: Readonly<Record<string, KindName>> = {
  size: "length",
  lineHeight: "length",
  weight: "weight",
  tracking: "tracking",
  font: "font",
};

const BY_GROUP: Readonly<Record<string, KindName>> = {
  color: "color",
  elevation: "shadow",
  shape: "length",
  state: "number",
  spacing: "length",
};

/** The kind of the token at `path`: the group says it, and inside `type` and `motion` the last segment does. */
export const kindOfPath = (path: readonly string[]): KindName => {
  const [group = "", ...rest] = path;
  const last = path.at(-1) ?? "";
  let kind: KindName | undefined = BY_GROUP[group];

  if (group === "type") {
    kind = last.endsWith("Font") ? "font" : LAST_SEGMENT_KINDS[last];
  } else if (group === "motion") {
    kind = last.startsWith("easing") ? "easing" : "duration";
  }

  return kind ?? (rest.length ? "length" : "color");
};

/** The kind a value has when it is a token or a hook (a hook has its fallback's). */
export const kindOfExpr = (expr: Expr): KindName | undefined => {
  let kind: KindName | undefined;

  if (expr.k === "token") {
    kind = kindOfPath(expr.path);
  } else if (expr.k === "hook") {
    kind = kindOfPath(expr.fallback);
  }

  return kind;
};

const at = (path: readonly string[]): unknown =>
  path.reduce<unknown>(
    (node, key) => (node as Record<string, unknown>)[key],
    tokens,
  );

/** The real value of an expression, as the builder's validators and `defineBlock` receive it. */
export const toValue = (expr: Expr): unknown => {
  let value: unknown;

  if (expr.k === "lit") {
    value = expr.v;
  } else if (expr.k === "token") {
    value = at(expr.path);
  } else if (expr.k === "hook") {
    value = hook(expr.name, at(expr.fallback) as never);
  } else {
    value = expr.items.map(toValue);
  }

  return value;
};

/** What a written definition needs besides `defineBlock`: the token groups it reads and the hooks it makes. */
export interface Used {
  readonly groups: Set<string>;
  readonly hooks: Map<string, { id: string; name: string; fallback: string }>;
  css: boolean;
  /** The block's own export name, which a hook constant must not take. */
  readonly exportName?: string;
}

export const newUsed = (exportName?: string): Used => ({
  groups: new Set(),
  hooks: new Map(),
  css: false,
  exportName,
});

const NUMERIC = /^\d+$/;

/** A token path as source: `color.primary`, `spacing[3]`, `type.labelLarge.size`. */
export const pathSource = (path: readonly string[], used: Used): string => {
  used.groups.add(path[0] ?? "");

  return path.reduce(
    (text, key, index) =>
      index === 0
        ? key
        : `${text}${NUMERIC.test(key) ? `[${key}]` : `.${key}`}`,
    "",
  );
};

const camel = (name: string): string =>
  name.replace(/-([a-z0-9])/g, (_match, char: string) => char.toUpperCase());

const hookId = (name: string, used: Used): string => {
  const taken = new Set([
    ...used.groups,
    ...[...used.hooks.values()].map((entry) => entry.id),
  ]);
  let id = camel(name);

  while (
    taken.has(id) ||
    id === used.exportName ||
    Object.hasOwn(tokens, id) ||
    RESERVED.has(id) ||
    takenByBlockFile(id)
  ) {
    id = `${id}Hook`;
  }
  if (!IDENTIFIER.test(id)) {
    throw new Error(
      `the custom property --${name} makes no plain identifier for its hook constant; rename it`,
    );
  }

  return id;
};

/** A hook as source: its constant's name, declared once above the definition. */
const hookSource = (expr: Extract<Expr, { k: "hook" }>, used: Used): string => {
  const key = `${expr.name}|${expr.fallback.join(".")}`;
  const known = used.hooks.get(key);
  const fallback = pathSource(expr.fallback, used);
  const entry = known ?? {
    id: hookId(expr.name, used),
    name: expr.name,
    fallback,
  };

  used.hooks.set(key, entry);

  return entry.id;
};

/** An expression as TypeScript source; a tuple or a box is an array. */
export const toSource = (expr: Expr, used: Used): string => {
  let text: string;

  if (expr.k === "lit") {
    text = JSON.stringify(expr.v);
  } else if (expr.k === "token") {
    text = pathSource(expr.path, used);
  } else if (expr.k === "hook") {
    text = hookSource(expr, used);
  } else {
    text = `[${expr.items.map((item) => toSource(item, used)).join(", ")}]`;
  }

  return text;
};
