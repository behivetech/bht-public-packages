import { type Where } from "./build-error.js";
import { universalValue } from "./universal-value.js";

/** The pseudo-elements of `web` whose color native reads as a prop, the prop, and the properties it is read from (the first written). */
export const MAPPED_COLORS: Readonly<
  Record<string, { readonly prop: string; readonly from: readonly string[] }>
> = {
  "&::placeholder": { prop: "placeholderTextColor", from: ["color"] },
  "&::selection": {
    prop: "selectionColor",
    from: ["backgroundColor", "color"],
  },
};

/** What native makes of a `::placeholder` or `::selection` block of the `web` hatch. */
export type MappedColor =
  | { readonly kind: "mapped"; readonly value: unknown }
  | { readonly kind: "unsupported"; readonly property: string }
  | { readonly kind: "none" };

/**
 * The color of a `::placeholder` or `::selection` block, when native can have it: a universal color or a
 * token. The `web` hatch takes any CSS value (`currentColor`, `color-mix()`, a `css` value), which native has
 * no form for, so such a value is `unsupported` and skipped on native (the report says so) instead of failing
 * the build of the whole file.
 *
 * @param block The value of `web[selector]`.
 * @param selector `"&::placeholder"` or `"&::selection"`.
 */
export const mappedColor = (block: unknown, selector: string): MappedColor => {
  const entry = Object.hasOwn(MAPPED_COLORS, selector)
    ? MAPPED_COLORS[selector]
    : undefined;
  const source =
    entry && typeof block === "object" && block !== null
      ? entry.from.find((property) => Object.hasOwn(block, property))
      : undefined;
  let result: MappedColor = { kind: "none" };

  if (source !== undefined) {
    const value = (block as Record<string, unknown>)[source];
    const where: Where = { file: "", path: "" };

    try {
      universalValue("color", value, where);
      result = { kind: "mapped", value };
    } catch {
      result = { kind: "unsupported", property: source };
    }
  }

  return result;
};

/** The `pseudo` names whose color native reads as a prop, and the selector key of `MAPPED_COLORS` each stands for. */
export const MAPPED_PSEUDO: Readonly<Record<string, string>> = {
  placeholder: "&::placeholder",
  selection: "&::selection",
};

/**
 * The properties of a `pseudo` entry that `mappedColor` reads: its style properties over its `web` declarations,
 * as the `&::placeholder` block it replaces held them in one object.
 */
export const pseudoColorBlock = (entry: unknown): unknown =>
  typeof entry === "object" && entry !== null
    ? {
        ...((entry as { web?: object }).web ?? {}),
        ...Object.fromEntries(
          Object.entries(entry).filter(([key]) => key !== "web"),
        ),
      }
    : entry;
