import { A11Y_NAMED_KEY } from "./a11y-keys.js";
import type { A11yRuntime } from "./a11y-types.js";
import { warnInDevelopment } from "./warn.js";

/** The accessibility values of a node: fixed, from the variants, or runtime; any key of `a11y`. */
export type A11yValues = Readonly<Record<string, unknown>>;

/** A node of a definition, read loosely: the types guarantee its shape for `defineBlock`, a generated native module's structure is the same shape. */
interface NodeLike {
  readonly a11y?: A11yValues;
  readonly children?: Readonly<Record<string, NodeLike | undefined>>;
  readonly variants?: Readonly<Record<string, NodeLike | undefined>>;
}

/** The merge: each layer over the one before it, a key a layer leaves out (or sets to `undefined`) keeps the earlier value. */
export const mergeA11y = (
  layers: readonly (A11yValues | undefined)[],
): A11yValues =>
  Object.fromEntries(
    layers.flatMap((layer) =>
      Object.entries(layer ?? {}).filter(([, value]) => value !== undefined),
    ),
  );

/** Whether a runtime value is text with nothing in it: no accessible name, however it is read. */
const isBlank = (value: unknown): boolean =>
  typeof value === "string" && value.trim() === "";

/** The runtime keys that are never merged: a role is fixed in the definition (contract 7.1), and `named` says where the name comes from and writes nothing. */
const NOT_MERGED: readonly string[] = ["role", A11Y_NAMED_KEY];

/**
 * The runtime values that become attributes or props: without a `role` and `named` (`NOT_MERGED`), and without a
 * blank text: an empty `label` names nothing on the web and reads as an empty name on native, so both platforms
 * get none, and development says so. The types cannot ask for a non-empty string, so this is where it is caught.
 */
const writtenValues = (runtime: A11yRuntime | undefined): A11yValues =>
  Object.fromEntries(
    Object.entries(runtime ?? {}).filter(([key, value]) => {
      const blank = isBlank(value);

      if (blank) {
        warnInDevelopment(
          () =>
            `a11y.${key} is empty: it is left out, and the node has no accessible name from it`,
        );
      }

      return !NOT_MERGED.includes(key) && !blank;
    }),
  );

/**
 * The merged `a11y` of the root or of one child (contract 7.1): its fixed values, then those of each active
 * variant in the order the variants are written (a later one wins), or for a child those of the variant's own
 * copy of it, then the runtime values.
 *
 * @param definition The block's definition (or a native module's structure).
 * @param active The names of the variants that are on.
 * @param node The child's name, or `undefined` for the root.
 * @param runtime The values `useBlock` or `childProps` was given.
 */
export const a11yOf = (
  definition: unknown,
  active: ReadonlySet<string>,
  node: string | undefined,
  runtime: A11yRuntime | undefined,
): A11yValues => {
  const root = definition as NodeLike;
  const variants = Object.entries(root.variants ?? {}).filter(([name]) =>
    active.has(name),
  );
  const own = node === undefined ? root : root.children?.[node];
  const copies = variants.map(([, variant]) =>
    node === undefined ? variant : variant?.children?.[node],
  );

  return mergeA11y([
    own?.a11y,
    ...copies.map((copy) => copy?.a11y),
    writtenValues(runtime),
  ]);
};
