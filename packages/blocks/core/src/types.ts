import type {
  A11yFixed,
  A11yInput,
  A11yRuntime,
  A11yState,
} from "./a11y-types.js";
import type {
  ChildHatches,
  Hatches,
  InsideEntry,
  RootHatches,
  Media,
  Nth,
  NthEntry,
  MediaEntry,
  Pseudo,
  PseudoEntry,
  StateChild,
  States,
  StateEntry,
} from "./hatch-types.js";
import type { UniversalStyle } from "./style.js";

/*
 * The shape of a definition and what the compiler checks about it (contract 563, sections 3 and
 * 10.4). Written against the contract's `types.ts`: root styles, `children`, `variants`, and the
 * keys every scope may carry, `states`, `nth`, `media`, `web` and `native` (#571, in `hatch-types.ts`).
 *
 * `a11y` (#570, in `a11y-types.ts`): the root and a child take the fixed keys, a variant the state keys only.
 */

/** A child: style properties and the hatches. It has no `children` and no `variants` (contract 3.2). */
export type ChildDefinition = UniversalStyle &
  ChildHatches & {
    a11y?: A11yFixed;
    vars?: VarMap;
  };

/**
 * The run-time custom properties a root or a child accepts: a camelCase name (what `useBlock` or
 * `childProps` takes) to the custom property it sets, written without its dashes. The web sets them in the
 * element's `style`; native has no custom properties and ignores them.
 */
export interface VarMap {
  [name: string]: string;
}

/** The children of a block or of a variant, by camelCase name. */
export interface ChildMap {
  [name: string]: ChildDefinition;
}

/** A variant: style properties and the children it changes. It has no `variants`. */
export type VariantDefinition = UniversalStyle &
  Hatches & {
    a11y?: A11yState;
    children?: ChildMap;
  };

/** The root: style properties, `children` and `variants`. */
export type BlockDefinition = UniversalStyle &
  RootHatches & {
    a11y?: A11yFixed;
    vars?: VarMap;
    children?: ChildMap;
    variants?: { [name: string]: VariantDefinition };
  };

// ---------------------------------------------------------------------------
// Exactness: an unknown key at any level is a compile error
// ---------------------------------------------------------------------------

/** The keys of `T` that `Allowed` does not have, each typed `never`, so naming one is an error. */
type Extra<T, Allowed> = { [K in Exclude<keyof T, keyof Allowed>]: never };

/** Each entry of a group (`states`, `nth`, `media`) holds only what `Allowed` has: an unknown property is an error. */
type Entries<G, Allowed> = { [K in keyof G]: Extra<G[K], Allowed> };

/**
 * The groups of a scope: a name the vocabulary does not have is an error, and so is an entry property it does
 * not have. `StateAllowed` is what a state may hold.
 */
type ScopeExtras<T, StateAllowed> = (T extends { states: infer S }
  ? { states: Extra<S, States> & Entries<S, StateAllowed> }
  : unknown) &
  (T extends { nth: infer N }
    ? { nth: Extra<N, Nth> & Entries<N, NthEntry> }
    : unknown) &
  (T extends { pseudo: infer P }
    ? { pseudo: Extra<P, Pseudo> & Entries<P, PseudoEntry> }
    : unknown) &
  (T extends { media: infer M }
    ? {
        media: Extra<M, Media> & {
          [K in keyof M]: Extra<M[K], MediaEntry> &
            (M[K] extends { web: infer W }
              ? {
                  // an at-rule is the node's `web`, not an entry's
                  web: {
                    [P in keyof W as P extends `@${string}` ? P : never]: never;
                  };
                }
              : unknown);
        };
      }
    : unknown);

/**
 * Each entry of `inside` names a block and one of that block's variants: a variant it does not have is an error,
 * and so is a property an entry does not have (contract 984, 3.7).
 */
type InsideExtras<T> = T extends { inside: readonly (infer E)[] }
  ? {
      inside: readonly (E extends { block: infer B }
        ? { block: B; variant: VariantNames<B> } & Omit<
            InsideEntry,
            "block" | "variant"
          > &
            Extra<E, InsideEntry>
        : never)[];
    }
  : unknown;

/** The keys of an `a11y` object that `Allowed` does not have (a `label` in a definition, a `role` in a variant) are errors. */
type A11yExtras<T, Allowed> = T extends { a11y: infer A }
  ? { a11y: Extra<A, Allowed> }
  : unknown;

type ChildKeys<D> = D extends { children: infer C } ? keyof C : never;

type VariantMap<D> = D extends { variants: infer V } ? V : Record<never, never>;

/** `@keyframes` and `@page` blocks in `web` and `hitSlop` in `native` are the root's: a child or a variant that has one is an error, as `defineBlock` refuses it. `@container` and `@media` blocks are every node's. */
type RootOnlyExtras<T> = (T extends { web: infer W }
  ? {
      web: {
        [
          K in keyof W as K extends `@container ${string}` | `@media ${string}`
            ? never
            : K extends `@${string}`
              ? K
              : never
        ]: never;
      };
    }
  : unknown) &
  (T extends { native: infer N }
    ? { native: { [K in keyof N as K extends "hitSlop" ? K : never]: never } }
    : unknown);

/** The children an entry of a group (`states` or `nth`) of `T` nests: only names the block declares at the top level, with style properties only. */
type NestedChildren<D, G> = {
  [K in keyof G]: G[K] extends { children: infer C }
    ? {
        children: {
          [N in keyof C]: N extends ChildKeys<D>
            ? Extra<C[N], StateChild>
            : never;
        };
      }
    : unknown;
};

/** The children a state or an `nth` entry of `T` nests (`states.hover.children.label`, `nth.last.children.cell`). */
type StateChildren<D, T> = (T extends { states: infer S }
  ? { states: NestedChildren<D, S> }
  : unknown) &
  (T extends { nth: infer N } ? { nth: NestedChildren<D, N> } : unknown);

type ChildExtras<D, C> = {
  [K in keyof C]: Extra<C[K], ChildDefinition> &
    ScopeExtras<C[K], StateEntry> &
    InsideExtras<C[K]> &
    RootOnlyExtras<C[K]> &
    A11yExtras<C[K], A11yFixed> &
    StateChildren<D, C[K]>;
};

type VariantExtras<D> = {
  [V in keyof VariantMap<D>]: Extra<VariantMap<D>[V], VariantDefinition> &
    ScopeExtras<VariantMap<D>[V], StateEntry> &
    InsideExtras<VariantMap<D>[V]> &
    RootOnlyExtras<VariantMap<D>[V]> &
    A11yExtras<VariantMap<D>[V], A11yState> &
    StateChildren<D, VariantMap<D>[V]> &
    (VariantMap<D>[V] extends { children: infer VC }
      ? {
          // a variant may only change children the block declares at the top level
          children: {
            [K in keyof VC]: K extends ChildKeys<D>
              ? Extra<VC[K], ChildDefinition> & { vars?: never } & ScopeExtras<
                    VC[K],
                    StateEntry
                  > &
                  InsideExtras<VC[K]> &
                  RootOnlyExtras<VC[K]> &
                  A11yExtras<VC[K], A11yFixed> &
                  StateChildren<D, VC[K]>
              : never;
          };
        }
      : unknown);
};

/** What `defineBlock` checks on top of `D extends BlockDefinition`: the keys that are not allowed. */
export type Checked<D> = Extra<D, BlockDefinition> &
  ScopeExtras<D, StateEntry> &
  InsideExtras<D> &
  A11yExtras<D, A11yFixed> &
  StateChildren<D, D> &
  (D extends { children: infer C }
    ? { children: ChildExtras<D, C> }
    : unknown) &
  (D extends { variants: unknown } ? { variants: VariantExtras<D> } : unknown);

// ---------------------------------------------------------------------------
// The block and the names it carries
// ---------------------------------------------------------------------------

declare const blockBrand: unique symbol;
declare const shapeBrand: unique symbol;

type ChildKeysOf<D> = "children" extends keyof D
  ? D extends { children?: infer C }
    ? keyof NonNullable<C> & string
    : never
  : never;
type VariantKeysOf<D> = "variants" extends keyof D
  ? D extends { variants?: infer V }
    ? keyof NonNullable<V> & string
    : never
  : never;

/**
 * What `defineBlock` returns: the name and the definition, with their literal types kept. The optional
 * `shape` member exists only in the types: it carries the child and variant names as plain unions, so a
 * block is assignable to `StylesFor<B>` only when its names are a subset of `B`'s (an object type with
 * an extra key is otherwise assignable to one without it).
 */
export interface Block<N extends string, D extends BlockDefinition> {
  readonly [blockBrand]: true;
  readonly [shapeBrand]?: {
    readonly children: ChildKeysOf<D>;
    readonly variants: VariantKeysOf<D>;
  };
  readonly name: N;
  readonly definition: D;
}

/** Any block, for constraints. */
export type AnyBlock = Block<string, BlockDefinition>;

/** The definition of a block. */
export type DefOf<B> = B extends Block<string, infer D> ? D : never;

/** The names of the children a block declares. */
export type ChildNames<B> =
  DefOf<B> extends { children: infer C } ? keyof C & string : never;

/** The names of the variants a block declares. */
export type VariantNames<B> =
  DefOf<B> extends { variants: infer V } ? keyof V & string : never;

/**
 * The `variants` argument: `VariantsOf<B>` for a block with variants. A block with none accepts
 * no key at all: a mapped type over `never` is `{}`, which TypeScript does not check object
 * literals against, so the empty case is spelled out here and only here. `VariantsOf` stays the
 * plain shape, so a component can extend it with its own props.
 */
export type VariantProps<B> = [VariantNames<B>] extends [never]
  ? Record<string, never>
  : VariantsOf<B>;

/** A component's variant props, derived from its block (the contract's shape: extendable). */
export type VariantsOf<B> = { [V in VariantNames<B>]?: boolean | undefined };

/**
 * The type of a component's `styles` prop: a block made by `defineBlock` whose children and variants are
 * all ones `B` declares. A name `B` does not have is a type error, so is any override of a block that
 * has no children or no variants.
 */
export type StylesFor<B extends AnyBlock> = AnyBlock & {
  readonly [shapeBrand]?: {
    readonly children: ChildNames<B>;
    readonly variants: VariantNames<B>;
  };
};

// ---------------------------------------------------------------------------
// What `resolveBlock` takes and returns
// ---------------------------------------------------------------------------

/** Position among the siblings, 0-based; native needs it for `nth` (contract 5.5), the web ignores it. */
export interface Position {
  readonly index: number;
  readonly count: number;
}

type ChildDef<B, K> =
  DefOf<B> extends { children: infer C }
    ? K extends keyof C
      ? C[K]
      : never
    : never;

/** The variants' entries for the child `K`, or `never` when no variant changes it. */
type VariantChildDefs<B, K> =
  DefOf<B> extends { variants: infer V }
    ? {
        [N in keyof V]: V[N] extends { children: infer C }
          ? K extends keyof C
            ? C[K]
            : never
          : never;
      }[keyof V]
    : never;

/** Whether the child `K` carries `nth`, in its own entry or under a variant: then its position is needed. */
type NeedsPosition<B, K> = [
  Extract<ChildDef<B, K> | VariantChildDefs<B, K>, { nth: object }>,
] extends [never]
  ? false
  : true;

/**
 * The per-child input: the position among the siblings, required for a child that has `nth` (on native it is
 * how the rule matches; the web ignores it, so a renderer writes one code path), and the runtime `a11y`,
 * required with a `label`, `labelledBy` or `named: true` when the child's role, or its role under a variant, needs a name.
 */
export type NodeInput<B, K> = (NeedsPosition<B, K> extends true
  ? { position: Position }
  : { position?: Position }) &
  A11yInput<ChildDef<B, K> | VariantChildDefs<B, K>> & {
    /** Values for the custom properties the child declares in `vars` (web only; native ignores them). CSS-encode each value: `cssUrl` for a URL. */
    vars?: VarValues<ChildVarNames<B, K>>;
  };

/** The names of the run-time custom properties the root declares in `vars`. */
export type RootVarNames<B> =
  DefOf<B> extends { vars: infer V } ? keyof V & string : never;

/** The names of the run-time custom properties the child `K` declares in `vars`. */
export type ChildVarNames<B, K> =
  ChildDef<B, K> extends { vars: infer V } ? keyof V & string : never;

/** The values of the declared custom properties: only a declared name is accepted, so an unknown one is a type error. */
export type VarValues<N extends string> = [N] extends [never]
  ? { readonly [name: string]: never }
  : { readonly [K in N]?: string | undefined };

/** The rest argument for an input: optional when every member is optional, else required. */
export type ArgFor<I> =
  Record<never, never> extends I ? [input?: I] : [input: I];

/**
 * `childProps("name", input?)`: the input is required when that child needs its position. `Extra` is the
 * platform's own members (the web's `className`).
 */
export type ChildPropsFn<B, P, Extra = unknown> = <K extends ChildNames<B>>(
  name: K,
  ...input: ArgFor<NodeInput<B, K> & Extra>
) => P;

/**
 * What the web `resolveBlock` takes as its third argument: the consumer's `className`, the root's
 * `position`, accepted and ignored so a renderer writes one code path, and the root's runtime `a11y`
 * values (a `useBlock` call is stricter: it requires a label for a role that needs one). The native
 * members (`style`, the scheme) are in `native-types.ts`: the web type never carries them.
 */
export interface ResolveInput<B extends AnyBlock = AnyBlock> {
  /** The consumer's class names, placed first, as `getClassName` places them. */
  className?: string;
  /** Native only: where the element sits among its siblings; ignored on the web. */
  position?: Position;
  /** Runtime accessibility values (text and ids), merged over the definition's and the active variants'. A role cannot be set here. */
  a11y?: A11yRuntime;
  /**
   * An override block (the `styles` prop): its root class, and the classes of the variants it shares
   * with `B` that are on, follow the block's own; each child it declares gets its class likewise.
   */
  styles?: StylesFor<B>;
  /** Run-time custom property values, by the names the root declares in `vars`; written in the root's `style`. */
  vars?: Readonly<Record<string, string | undefined>>;
}

/**
 * What the web `useBlock` takes as its third argument (the contract's `RootInput`): `ResolveInput` with the
 * root's name (`label`, `labelledBy` or `named: true`) required when the root's role needs one (`dialog`, `slider`, ...).
 */
export type RootInput<B extends AnyBlock = AnyBlock> = A11yInput<DefOf<B>> & {
  /** The consumer's class names, merged into the root's classes as `getClassName` does. */
  className?: string;
  /** The `styles` prop: an override block made by `defineBlock`, typed to `B`'s children and variants. */
  styles?: StylesFor<B>;
  /** Values for the custom properties the root declares in `vars`, set in the root's `style`; native ignores them. CSS-encode each value (`cssUrl` for a URL): one with a `;`, `{`, `}` or `\` (quoted or not), a comment mark, a control character, an unquoted `url(` or a quote or bracket left open is skipped. */
  vars?: VarValues<RootVarNames<B>>;
  /** Native only: where this element sits among its siblings; ignored on the web. */
  position?: Position;
};

/** The `aria-*` attributes of a node: strings, and numbers for the range values and the level. */
export type AriaProps = {
  [attribute: `aria-${string}`]: string | boolean | number | undefined;
};

/**
 * The props to spread on an element: `className`, `role` (left out when an HTML element implies it) and
 * the `aria-*` attributes the node's accessibility declares (contract 7.1).
 */
export interface WebProps extends AriaProps {
  className?: string;
  role?: string;
  /** The run-time custom properties of `vars`, `--name: value`; the only inline style a block component has. */
  style?: Readonly<Record<`--${string}`, string>>;
}

/** What `resolveBlock` returns: the root's props and a function giving each child's. */
export interface ResolvedBlock<B> {
  readonly root: WebProps;
  readonly child: ChildPropsFn<B, WebProps, { className?: string }>;
}
