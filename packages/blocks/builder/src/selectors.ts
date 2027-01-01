import {
  BREAKPOINT_QUERIES,
  PRINT,
  REDUCED_MOTION,
  STATE_SELECTORS,
  toKebab,
} from "@behivetech/blocks.core/build";

export {
  NTH_SELECTORS,
  nthSelector,
  PSEUDO_SELECTORS,
  STATE_SELECTORS,
} from "@behivetech/blocks.core/build";

/**
 * The media query each `media` key wraps its rule in (contract 5.1), in the order the rules are written:
 * smallest breakpoint first, so a wider one wins where several match. The values are `breakpoints.scss`'s.
 */
export const MEDIA_QUERIES: Readonly<Record<string, string>> = {
  ...BREAKPOINT_QUERIES,
  [REDUCED_MOTION]: "(prefers-reduced-motion: reduce)",
  [PRINT]: "print",
};

/** `.Root`, the root's selector. */
export const rootSelector = (name: string): string => `.${name}`;

/** `.Root--v.Root`, the root under a variant. */
export const variantSelector = (name: string, variant: string): string =>
  `.${name}--${toKebab(variant)}.${name}`;

/** `.Root__c`, a child. */
export const childSelector = (name: string, child: string): string =>
  `.${name}__${toKebab(child)}`;

/** `.Root--v .Root__c`, a child while a variant is on. */
export const variantChildSelector = (
  name: string,
  variant: string,
  child: string,
): string => `.${name}--${toKebab(variant)} ${childSelector(name, child)}`;

/** `.Root--v`, the class an ancestor block has while its variant is on (`inside`, `unless`). */
export const variantClass = (name: string, variant: string): string =>
  `.${name}--${toKebab(variant)}`;

/**
 * `:not(:disabled, :focus, .Root--open)`, what a state's `unless` adds to its selector (contract 984, 3.3): one `:not`
 * for the states and the variants together, so the specificity is the one class the selector key it replaces had.
 *
 * @param name The block's root class name, which the variants are classes of.
 * @param unless The `unless` of the state, already checked.
 */
export const unlessSelector = (
  name: string,
  unless: { states: readonly string[]; variants: readonly string[] },
): string => {
  const names = [
    ...unless.states.map((state) => STATE_SELECTORS[state] as string),
    ...unless.variants.map((variant) => variantClass(name, variant)),
  ];

  return names.length ? `:not(${names.join(", ")})` : "";
};

/** `.Anc--v .Root`, a node of this block while an ancestor block has its variant on (`inside`, contract 984, 3.7). */
export const insideSelector = (
  ancestor: string,
  variant: string,
  node: string,
): string => `${variantClass(ancestor, variant)} ${node}`;
