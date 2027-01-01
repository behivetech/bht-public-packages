import type {
  NativeBrand,
  NativeBrandColors,
  NativePayload,
  Scheme,
} from "./native-types.js";
import type { AnyBlock } from "./types.js";

/*
 * A brand's colors on native. A generated `<name>.block.native.ts` holds the registry's colors, resolved, because
 * the published packages are built once for every app. A brand cannot recolor them in the app's build, so the
 * runtime does, by name: the builder records the token every color property of every entry read
 * (`tokens: { root: { borderTopColor: "md-sys-color-outline-variant" } }`), and the runtime gives that property the
 * brand's color for that token in the scheme in use.
 *
 * - A property with no recorded name (a literal color, or a block a builder without this record generated) is never
 *   touched, and neither is a token the brand leaves out: it keeps the color the builder wrote.
 * - Two tokens that share a registry color are two names, so a brand that gives them different colors recolors each
 *   property with its own.
 * - An accent (`hook("brand-red-vivid", fallback)`) is recorded under its own name: the brand's value of it replaces
 *   the property, and when the brand has no such accent the property takes the brand's color for the fallback's token (the first
 *   recorded name the brand has wins).
 */

/** The recolored entries of one brand, by scheme: an entry maps to the object it was recolored to (or to itself). */
const recolored = new WeakMap<
  NativeBrand,
  { [scheme in Scheme]?: WeakMap<object, object> }
>();

const hasOwn = (object: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(object, key);

/** The name the brand gives a color for, of the names a property records: the first it has. */
const colorOf = (
  recorded: string | readonly string[],
  colors: NativeBrandColors,
): string | undefined => {
  const name = [recorded].flat().find((token) => hasOwn(colors, token));

  return name === undefined ? undefined : colors[name];
};

/** The entry with each property that has a recorded token the brand gives set to the brand's color. */
const recolor = (
  entry: object,
  names: Readonly<Record<string, string | readonly string[]>>,
  colors: NativeBrandColors,
): object => {
  let changed = false;
  const next = Object.fromEntries(
    Object.entries(entry).map(([property, value]) => {
      const out: unknown =
        (hasOwn(names, property)
          ? colorOf(names[property] as string | readonly string[], colors)
          : undefined) ?? value;

      changed = changed || out !== value;

      return [property, out];
    }),
  );

  return changed ? next : entry;
};

/** Reads one entry of a block's sheet by its key, or `undefined` when the sheet has none. */
export type SheetReader = (key: string) => object | undefined;

/** The cache of one brand's recolored entries in one scheme, made on first use. */
const cacheOf = (
  brand: NativeBrand,
  scheme: Scheme,
): WeakMap<object, object> => {
  const known = recolored.get(brand) ?? {};
  const cache = known[scheme] ?? new WeakMap<object, object>();

  recolored.set(brand, { ...known, [scheme]: cache });

  return cache;
};

/**
 * Reads a block's sheet for a scheme, in a brand's colors when one is given and as the builder wrote it when not.
 *
 * @param payload The block's native payload, `undefined` for a block made by `defineBlock` (nothing to read).
 * @param scheme The scheme whose sheet is read.
 * @param brand The brand to read it in, or `undefined` for the registry's own colors.
 * @returns A function from an entry key to its style object, `undefined` when the sheet has no such entry.
 */
export const sheetReader = (
  payload: NativePayload<AnyBlock> | undefined,
  scheme: Scheme,
  brand: NativeBrand | undefined,
): SheetReader => {
  const sheet: Readonly<Record<string, object>> = payload?.sheets[scheme] ?? {};
  const plain: SheetReader = (key) =>
    hasOwn(sheet, key) ? sheet[key] : undefined;
  const tokens = payload?.tokens;
  const branded =
    (colors: NativeBrandColors, cache: WeakMap<object, object>): SheetReader =>
    (key) => {
      const entry = plain(key);
      const names = tokens && hasOwn(tokens, key) ? tokens[key] : undefined;
      let read = entry;

      if (entry && names) {
        read = cache.get(entry) ?? recolor(entry, names, colors);
        cache.set(entry, read);
      }

      return read;
    };

  // with no brand the read is the plain lookup: nothing to recolor on the default path
  return brand ? branded(brand.colors[scheme], cacheOf(brand, scheme)) : plain;
};
