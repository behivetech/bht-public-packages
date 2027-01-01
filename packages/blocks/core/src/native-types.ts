import type { ReactNode } from "react";
import type { A11yInput, A11yRuntime } from "./a11y-types.js";
import type { NativeA11y } from "./a11y-native.js";
import type {
  AnyBlock,
  ChildNames,
  ChildPropsFn,
  DefOf,
  Position,
  StylesFor,
} from "./types.js";

/*
 * The native half of the types (contract 563, 5.3 and 5.7). They live apart from `types.ts` so the
 * web entry never sees a native-only member: `style` is not an option of the web `useBlock`, and
 * the web `WebProps` has no `style`. The two `index` files export their own.
 */

/** The two color schemes a native block is baked for. */
export type Scheme = "light" | "dark";

/** The colors of one scheme in a brand table: a token's custom property name without its dashes, and its color. */
export type NativeBrandColors = Readonly<Record<string, string>>;

/**
 * A brand's colors for React Native, which has no custom properties: the table the tokens generator writes
 * (`BRAND_NATIVE_OUT`, beside the colors-only sheet of the same `BRAND_*` options). Its colors are the roles
 * (`md-sys-color-primary`), the status colors the brand's accents replace (`color-success`) and the accents
 * themselves (`brand-red-vivid`).
 */
export interface NativeBrand {
  /** The brand's id (`BRAND_ID`), which a contrast finding names; `null` when it has none. */
  readonly brand?: string | null;
  /** The color of each token in each scheme. */
  readonly colors: {
    readonly light: NativeBrandColors;
    readonly dark: NativeBrandColors;
  };
}

/** The props of `BlockSchemeProvider`, the same on both platforms. */
export interface BlockSchemeProps {
  /** The color scheme every block below it uses on native; left out, the one of the provider above it, else the device's. */
  scheme?: Scheme;
  /**
   * The brand whose colors every block below it uses on native, in place of the registry's. Left out, the
   * provider above it decides; `null` takes the brand off below this one. The web ignores it: a brand reaches
   * the web through its colors-only sheet.
   */
  brand?: NativeBrand | null;
  children?: ReactNode;
}

/** When an entry of the native StyleSheet applies; every set member must hold. */
export interface NativeWhen {
  readonly variant?: string;
  /** `hover`, `focusVisible` or `pressed` (holds while the node's handlers say it is), `disabled` or `invalid` (while the node's accessibility state says it is). */
  readonly state?: string;
  /** Several states that must all hold: a state nested in a state (`focusVisible` then `pressed`). Set instead of `state`. */
  readonly states?: readonly string[];
  /** The states and variants the rule does not apply under (`unless`); a name native does not know is left out of the list by the builder. */
  readonly unless?: {
    readonly states?: readonly string[];
    readonly variants?: readonly string[];
  };
  /** A state of the root (`hover`, `focusVisible` or `pressed`): holds while the root's handlers say it does. Set on a child's rule that a state of the root nests (`states.hover.children.label`). */
  readonly rootState?: string;
  /** An `nth` position name or formula (`"3n+2"`): holds when the node's position matches (contract 5.5). */
  readonly nth?: string;
  /** A breakpoint name, `maxSm` or `reducedMotion`: holds while the window is that wide (`maxSm`: narrower than sm), or reduced motion is on (5.6). `print` is never written to native. */
  readonly media?: string;
}

/** One StyleSheet entry, in the order the web cascade would apply it (specificity, then source order). */
export interface NativeRule {
  readonly key: string;
  readonly when?: NativeWhen;
}

/** One StyleSheet: the entries of a scheme, by key (`root`, `--primary`, `__label`, `root~text`). */
export type NativeSheet = Readonly<Record<string, object>>;

/** What the generated `<name>.block.native.ts` holds: the sheets per color scheme and the ordered rules per node. */
export interface NativePayload<B extends AnyBlock> {
  /** The block without styles: the names of its children and variants, and `hitSlop`. */
  readonly structure: object;
  /** An entry that reads no color token is the same object in `light` and `dark`. */
  readonly sheets: { readonly light: NativeSheet; readonly dark: NativeSheet };
  readonly plan: { readonly root: readonly NativeRule[] } & {
    readonly children: { readonly [K in ChildNames<B>]: readonly NativeRule[] };
  };
  /**
   * The token every color property reads, by entry key (`{ root: { borderTopColor: "md-sys-color-outline-variant" } }`),
   * the name a brand's table keys its color by. A brand accent (`hook("brand-red-vivid", fallback)`) lists its own
   * name and then the fallback's (`["brand-red-vivid", "md-sys-color-primary"]`), and the brand's first one wins;
   * any other hook is the token it falls back to. A color written as a literal has no name. The entry
   * itself holds the registry's color, so without a brand the block renders as it always did. Missing from a
   * module a builder that did not write it generated, which no brand recolors.
   */
  readonly tokens?: Readonly<
    Record<string, Readonly<Record<string, string | readonly string[]>>>
  >;
}

/** A `hitSlop`: one number for all four sides, or the sides the builder checked (`{ top, right, bottom, left }`). The shape React Native's `hitSlop` prop takes. */
export type HitSlop =
  | number
  | {
      readonly top?: number;
      readonly right?: number;
      readonly bottom?: number;
      readonly left?: number;
    };

/** The interaction states a node can be in (contract 5.6). */
export type StateName = "hover" | "focusVisible" | "pressed";

/**
 * Which states hold for one node: `pressed` between press in and out, `hover` while a pointer is over it,
 * `focusVisible` while it has focus. `disabled` and `invalid` are the node's accessibility state: the resolver sets
 * them from the merged `a11y`, a caller's own never reads them.
 */
export type NodeStates = {
  readonly [S in StateName | "disabled" | "invalid"]?: boolean;
};

/**
 * The props to spread on a native element: `style`, `hitSlop` on the root, and the handlers of the
 * interaction states the node's rules use (`onPressIn`, `onPressOut`, `onHoverIn`, `onHoverOut`, `onFocus`,
 * `onBlur`), and the accessibility props the node declares (`role`, `accessibilityState`, `accessibilityLabel`,
 * ..., contract 7.1).
 */
export interface NativeProps extends NativeA11y {
  /** Style objects, in order. Typed `object` so the array is accepted as the `style` prop of React Native's `View`, `Text` and `Pressable`. */
  readonly style: readonly object[];
  /** The root's `hitSlop` from the `native` hatch (a number or a box of numbers); a prop, not a style. */
  readonly hitSlop?: HitSlop;
  /** From the `::placeholder` color of the node's `web` hatch (the web keeps the pseudo-element). */
  readonly placeholderTextColor?: string;
  /** From the `::selection` color of the node's `web` hatch. */
  readonly selectionColor?: string;
  readonly [handler: `on${string}`]: ((...args: never[]) => void) | undefined;
}

/**
 * What native `resolveBlock` takes as its third argument: what the hook read. Every member is optional and
 * additive, so a caller that gives none gets the base styles and the variants' (`light`, no breakpoint
 * reached, no reduced motion, no state, no position).
 */
export interface NativeResolveInput<B extends AnyBlock = AnyBlock> {
  /** The color scheme whose sheet is used; `light` when it is not given. */
  scheme?: Scheme;
  /** A brand whose colors replace the registry's in the sheet (see `NativeBrand`); without it the sheet is used as the builder wrote it. */
  brand?: NativeBrand;
  /**
   * An override block (the `styles` prop), as its generated `<name>.block.native.ts` exports it. Its
   * entries for the root, for each child it declares and for the variants it shares with `B` that are on
   * come after the block's own, so they win.
   */
  styles?: StylesFor<B>;
  /** The window width in dp: a `media` breakpoint applies when it is at least the breakpoint's rem times 16. */
  width?: number;
  /** Whether the device asks for reduced motion: the `reducedMotion` rule applies while it is true. */
  reducedMotion?: boolean;
  /** Where the root sits among its siblings; without it the root's `nth` rules do not match. */
  position?: Position;
  /** The root's interaction states. They also restyle the children that a state of the root nests. */
  states?: NodeStates;
  /** Runtime accessibility values (text and ids), merged over the definition's and the active variants'. A role cannot be set here. */
  a11y?: A11yRuntime;
}

/** Consumer handlers by prop name (`onPressIn`, `onFocus`, ...). */
export type Handlers = {
  readonly [handler: `on${string}`]: ((...args: never[]) => void) | undefined;
};

/**
 * What native `useBlock` takes as its third argument: the consumer's `style`, the root's position and its
 * handlers, and the root's runtime `a11y`, required with a `label`, `labelledBy` or `named: true` when the root's role needs a name.
 */
export type NativeRootInput<B extends AnyBlock = AnyBlock> = A11yInput<
  DefOf<B>
> &
  NativeRootOptions<B>;

/** The members of `NativeRootInput` that do not depend on the block. */
export interface NativeRootOptions<B extends AnyBlock = AnyBlock> {
  /** The `styles` prop: an override block made by `defineBlock`, typed to `B`'s children and variants. */
  styles?: StylesFor<B>;
  /** A React Native style (an object, or an array of them); it comes after the block's own styles. */
  style?: unknown;
  /** Where this element sits among its siblings (native only; the web ignores it). Without it the root's `nth` rules do not match. */
  position?: Position;
  /** The consumer's handlers for the root (`onPressIn`, `onFocus`, ...): called after the hook's own, never replacing them. */
  handlers?: {
    readonly [handler: `on${string}`]: ((...args: never[]) => void) | undefined;
  };
  /** The consumer's `hitSlop` for the root: it replaces the block's (`null` or missing keeps the block's). */
  hitSlop?: HitSlop | null;
}

/** What `childProps("name", input)` takes on native through `useBlock`: the position, the consumer's handlers for that child, and a style measured on the device. */
export interface NativeChildInput {
  handlers?: Handlers;
  /**
   * Lengths the renderer works out on the device (a safe-area inset, a measured width), in dp, placed before
   * the child's own styles, so the block's and an override's declarations of the same property win over it.
   * Numbers only: a color or a keyword does not depend on the device, so it belongs in the block.
   */
  baseStyle?: Readonly<Record<string, number>>;
}

/** What native `resolveBlock` returns: the root's props and a function giving each child's. */
export interface NativeResolvedBlock<B> {
  readonly root: NativeProps;
  readonly child: ChildPropsFn<B, NativeProps, { states?: NodeStates }>;
}
