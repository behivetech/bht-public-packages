import type { CssValue } from "./css.js";
import type { Color, UniversalStyle } from "./style.js";
import type { Token } from "./token-types.js";
import type { AnyBlock } from "./types.js";

/*
 * The types of the keys a node may carry besides style properties: `states`, `nth`, `media` and the `web` and
 * `native` hatches (contract 563, sections 3, 4.4 to 4.6). Copied from the contract's `types.ts`, so the
 * compiler rejects what the contract says it rejects. `a11y` is typed in `a11y-types.ts`.
 */

/** The properties that are web-only, written inside `web`. Values are verbatim strings, tokens or `css`. */
type WebOnlyProp =
  | "cursor"
  | "userSelect"
  | "whiteSpace"
  | "textOverflow"
  | "overflowX"
  | "overflowY"
  | "overflowWrap"
  | "isolation"
  | "content"
  | "transition"
  | "animation"
  | "background"
  | "font"
  | "translate"
  | "appearance"
  | "visibility"
  | "listStyle"
  | "textDecoration"
  | "objectFit"
  | "resize";

/** What `web` accepts as a value: text, a number, a token or a `css` value. */
export type WebValue = string | number | Token | CssValue;

/**
 * Declarations of the `web` hatch: the web-only properties, any universal one with a raw CSS value, custom
 * properties, and the vendor-prefixed ones (`WebkitLineClamp`, written `-webkit-line-clamp`).
 */
export type WebStyle = {
  [P in WebOnlyProp | keyof UniversalStyle]?: WebValue;
} & { [custom: `--${string}`]: WebValue } & {
  [
    prefixed:
      | `Webkit${string}`
      | `Moz${string}`
      | `Ms${string}`
      | `-webkit-${string}`
      | `-moz-${string}`
      | `-ms-${string}`
  ]: WebValue;
};

/**
 * The `web` hatch of a child or a variant: declarations that apply to the node itself. A key that starts with `&`
 * is still typed here, for the blocks that have not migrated, but a block styles only its own nodes and holds no
 * selector key: `block lint` fails one (`selector-key`) outside the `reachingSelectors` list of `blocks.lint`, and
 * the named keys that replace them are `pseudo`, `states`, `nth` and `inside` (contract 984).
 */
export type ScopedWebHatch = WebStyle & {
  [selector: `&${string}`]: WebStyle;
} & {
  /** A container query on this node, with a condition or a breakpoint's name (`"@container site-header (min-width: 64rem)"`, `"@container site-header lg"`): declarations only (a `&` block is refused by `block lint`). */
  [container: `@container ${string}`]: AtRuleBlock;
} & {
  /** A media query on this node (`"@media (min-width: 37.5rem) and (min-height: 46rem)"`): declarations and the named keys (`pseudo`, `states`, `nth`); a `&` block is refused by `block lint`. */
  [media: `@media ${string}`]: AtRuleBlock;
};

/** The declarations of a node: what a media entry's `web` holds (a `&` selector block is typed, and refused by `block lint`). */
export type WebBlock = WebStyle & { [selector: `&${string}`]: WebStyle };

/**
 * What a `"@media (...)"` or `"@container ..."` block of `web` holds (contract 984, section 5): declarations, and
 * the named keys of the node under that condition, `pseudo`, `states` and `nth` (a `&` selector block is typed, and
 * refused by `block lint`). Native skips the whole block.
 */
export type AtRuleBlock = WebBlock & {
  pseudo?: Pseudo;
  states?: ChildStates;
  nth?: Nth;
};

/**
 * The web hatch of the root: the same, `@keyframes <name>` blocks and `@page <name>` blocks (declarations, and the
 * margin boxes `"@top-left"` and the like). `block lint` refuses every selector key (`selector-key`).
 */
export type WebHatch = ScopedWebHatch & {
  [keyframes: `@keyframes ${string}`]: {
    [step: string]: WebStyle;
  };
} & {
  [page: `@page ${string}`]: WebStyle & { [box: `@${string}`]: WebStyle };
};

/** The names of `states`, in the order their rules are written (contract 984, 3.2). */
export type StateName =
  | "hover"
  | "focus"
  | "focusVisible"
  | "focusWithin"
  | "focusVisibleWithin"
  | "pressed"
  | "disabled"
  | "empty"
  | "invalid"
  | "delayedOpen"
  | "open";

/** What a pseudo-element of a node holds: style properties, and a `web` of declarations only (`content: '""'`). */
export type PseudoEntry = UniversalStyle & { web?: WebStyle };

/**
 * The pseudo-elements of a node's own element (contract 984, 3.1): `.Node::before` and the others. `placeholder` and
 * `selection` keep their mapping to `placeholderTextColor` and `selectionColor` on native; the rest are web only.
 */
export interface Pseudo {
  before?: PseudoEntry;
  after?: PseudoEntry;
  placeholder?: PseudoEntry;
  selection?: PseudoEntry;
  backdrop?: PseudoEntry;
  detailsMarker?: PseudoEntry;
}

/**
 * The states and variants a state does not apply under (contract 984, 3.3): `{ states: ["disabled", "focus"], variants:
 * ["open"] }` is `:not(:disabled, :focus, .Node--open)`. A variant is one of the block's own.
 */
export interface Unless {
  readonly states?: readonly StateName[];
  readonly variants?: readonly string[];
}

/**
 * What a child a state nests holds: style properties, its `pseudo` (the Toggle thumb's `::after`) and a `web` of
 * declarations only (a label that shows `inline` while its parent is open).
 */
export type StateChild = UniversalStyle & {
  pseudo?: Pseudo;
  web?: WebStyle;
};

/**
 * A state of a child, or a state nested in another state (`focusVisible` then `pressed` is `:focus-visible:active`):
 * style properties, `pseudo` (`.Node:hover::after`), `states`, `unless` and a `web` of declarations only.
 */
export type ChildStateEntry = UniversalStyle & {
  pseudo?: Pseudo;
  states?: ChildStates;
  unless?: Unless;
  web?: WebStyle;
};

/** The states of a child, or the states nested in a state. */
export type ChildStates = { [S in StateName]?: ChildStateEntry };

/**
 * One state of the root, a variant or a child: what a state of a child holds, and the children it restyles while it
 * holds (`.Root:hover .Root__label` on the web; on native the child takes the entry while the root's state holds, and
 * a child's own state nests children on the web only).
 */
export type StateEntry = ChildStateEntry & {
  children?: { [name: string]: StateChild };
};

/** The states `native` takes: style properties only, for the three a handler sets (contract 563, 5.6). */
export interface PlainStates {
  hover?: UniversalStyle;
  focusVisible?: UniversalStyle;
  pressed?: UniversalStyle;
}

/** States of the node's own element, and the user's hover, focus and press. The root's and a variant's may nest children. */
export type States = { [S in StateName]?: StateEntry };

/**
 * One `nth` entry of the root, a variant or a child: style properties, and the children it restyles while the node
 * holds that position (`.Root__body-row:last-child .Root__cell`, contract 984, 3.5): each is one the block declares at
 * the top level, with style properties, `pseudo` and a `web` of declarations only. Native skips the children and the
 * build report lists them.
 */
export type NthEntry = UniversalStyle & {
  children?: { [name: string]: StateChild };
};

/**
 * Sibling-position rules. `Entry` is what one entry holds: style properties for a `media` entry's `nth`, and
 * `NthEntry` (with the children it nests) on the root, a variant or a child.
 */
export interface Nth<Entry = UniversalStyle> {
  first?: Entry;
  last?: Entry;
  odd?: Entry;
  even?: Entry;
  notFirst?: Entry;
  notLast?: Entry;
  /** The last of two or more: `:last-child:not(:only-child)`. */
  lastOfMany?: Entry;
  /** A formula, `"3n"` or `"3n+2"`: `:nth-child(3n + 2)`. */
  [formula: `${number}n` | `${number}n+${number}`]: Entry | undefined;
}

/**
 * An entry of `media`: style properties, and `web` (declarations, no selector key and no at-rule), for what the
 * universal subset cannot say in that condition (a web-only animation that stops, `grid-template-areas` at a
 * breakpoint, a print-only value), and the named keys of the node under that condition (contract 984, section
 * 5): `pseudo` (a pseudo-element hidden on print), `states` (a state that changes only at a breakpoint, nested
 * states and `unless` included) and `nth`. The native renderer ignores `web` and the named keys, and the build
 * report lists them.
 */
export type MediaEntry = UniversalStyle & {
  web?: WebBlock;
  pseudo?: Pseudo;
  states?: ChildStates;
  nth?: Nth;
};

/**
 * The conditions of `media`: `maxSm` (`max-width` at the sm breakpoint), the breakpoints of `breakpoints.scss`,
 * reduced motion, and `print` (the web only: native ignores the entry).
 */
export interface Media {
  maxSm?: MediaEntry;
  sm?: MediaEntry;
  md?: MediaEntry;
  lg?: MediaEntry;
  xl?: MediaEntry;
  xxl?: MediaEntry;
  reducedMotion?: MediaEntry;
  print?: MediaEntry;
}

/** Native-only style properties, written inside `native`. */
export interface NativeOnlyStyle {
  elevation?: number;
  shadowColor?: Color;
  shadowOffset?: { readonly width: number; readonly height: number };
  shadowOpacity?: number;
  shadowRadius?: number;
  includeFontPadding?: boolean;
  textAlignVertical?: "auto" | "top" | "bottom" | "center";
}

/** The native hatch of a child or a variant: native-only properties, universal ones that differ on native, and native-only states. */
export type ScopedNativeHatch = NativeOnlyStyle &
  UniversalStyle & {
    readonly states?: PlainStates;
  };

/** The native hatch of the root: the same, and `hitSlop`, a prop of the root element (a number or a box of numbers). */
export type NativeHatch = ScopedNativeHatch & {
  readonly hitSlop?:
    | number
    | {
        readonly top?: number;
        readonly right?: number;
        readonly bottom?: number;
        readonly left?: number;
      };
};

/**
 * One entry of `inside` (contract 984, 3.7): this node's own styles while an ancestor block, imported from its
 * `.block.ts`, has the named variant. `defineBlock` checks that `variant` is one of that block's.
 */
export type InsideEntry = UniversalStyle & {
  block: AnyBlock;
  variant: string;
  web?: WebStyle;
};

/** The keys a variant or a child may carry besides style properties: no `@keyframes` and no `hitSlop`, which are the root's. */
export interface Hatches {
  states?: States;
  nth?: Nth<NthEntry>;
  media?: Media;
  pseudo?: Pseudo;
  inside?: readonly InsideEntry[];
  web?: ScopedWebHatch;
  native?: ScopedNativeHatch;
}

/** What the root may carry: the same, with the root-only members of `web` and `native`. */
export type RootHatches = Omit<Hatches, "web" | "native"> & {
  web?: WebHatch;
  native?: NativeHatch;
};

/**
 * What a child may carry: the same as a variant. A state of a child may nest the other children the block declares
 * (`.Root__more[open] .Root__more-open`); native skips them.
 */
export type ChildHatches = Hatches;
