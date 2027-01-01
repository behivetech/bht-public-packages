import { hexOf } from "./a11y-color.js";
import type { NodeFacts } from "./a11y-facts.js";
import { has } from "./a11y-length.js";
import { isToken } from "./token-value.js";

/*
 * Where a color of a node comes from, and what is behind it: the one resolver the text-contrast and the
 * focus-ring checks share, so a `transparent` background, a color written in `web` and a declared surface mean
 * the same to both. A platform reads its own value: the web reads the `web` hatch first (a color or background
 * written there is the web's), native reads the `native` hatch first (a color or background written there is
 * native's, as a variant's `native: { backgroundColor }` is) and then the universal style.
 */

/** The platform a color is read for. */
export type Platform = "web" | "native";

/** Where a color property of a node comes from. */
export type Source =
  | { readonly kind: "value"; readonly value: unknown }
  | { readonly kind: "unknown"; readonly reason: string }
  | { readonly kind: "none" };

/** The properties each platform's hatch can set a color through. */
const HATCH_COLORS: Readonly<
  Record<Platform, Readonly<Record<string, readonly string[]>>>
> = {
  web: {
    color: ["color"],
    backgroundColor: ["backgroundColor", "background"],
  },
  native: {
    color: ["color"],
    backgroundColor: ["backgroundColor"],
  },
};

/**
 * What a color says that is not a color of its own: `inherit` (the text color is the parent's) and `none` or
 * `transparent` (the background shows what is under the node). Such a node sets nothing for that platform, so
 * the next node of the chain (the root), or the declared surface, answers.
 */
const SEES_THROUGH: Readonly<Record<string, readonly string[]>> = {
  color: ["inherit"],
  backgroundColor: ["none", "transparent"],
};

/**
 * The first of `nodes` that sets `prop` for `platform`. A platform's own hatch (`web`, or `native`) wins over the
 * style: a color or background there that is a token, a hook or a `#hex` is a color like any other, a see-through one
 * (`inherit`, `none`, `transparent`) passes to the next node even when the style sets a color (that one is
 * the other platform's), and any other text (a `var()`, a gradient) cannot be measured. A color that is inherited all the
 * way up the chain, with no node setting one, is unknown, not absent.
 *
 * @param nodes The node, then the root.
 * @param prop `color` or `backgroundColor` (any other property reads the style).
 * @param platform Which platform's value is wanted.
 */
export const sourceOf = (
  nodes: readonly NodeFacts[],
  prop: string,
  platform: Platform,
): Source => {
  const sees = (value: unknown) =>
    typeof value === "string" &&
    (SEES_THROUGH[prop] ?? []).includes(value.trim());
  let source: Source = { kind: "none" };
  let inherited = false;

  for (const node of nodes) {
    const hatch = platform === "web" ? node.web : node.native;
    const key = (HATCH_COLORS[platform][prop] ?? []).find((name) =>
      has(hatch, name),
    );
    const written = key === undefined ? undefined : hatch[key];
    const style = node.style[prop];

    if (key !== undefined && sees(written)) {
      inherited = inherited || prop === "color";
    } else if (key !== undefined) {
      // a token, a hook or a #hex written in the hatch is a color like any other; any other text cannot be measured
      source =
        isToken(written) || (typeof written === "string" && hexOf(written))
          ? { kind: "value", value: written }
          : { kind: "unknown", reason: `${prop} is set in ${platform}` };
    } else if (style !== undefined && !sees(style)) {
      source = { kind: "value", value: style };
    } else if (style !== undefined) {
      inherited = inherited || prop === "color";
    }
    if (source.kind !== "none") {
      break;
    }
  }

  return source.kind === "none" && inherited
    ? {
        kind: "unknown",
        reason: `${prop} is inherited and no node of the block sets one`,
      }
    : source;
};

/** The surfaces a package declares, as tokens (custom property names). */
export const surfaceTokens = (
  surfaces: readonly string[],
): Array<{ name: string }> => surfaces.map((name) => ({ name }));

/**
 * What is behind a node: its own background (else the root's) when one is set, else each declared surface, else
 * nothing is known. A translucent background is measured over each declared surface.
 *
 * @param source The background `sourceOf` found.
 * @param surfaces The package's declared surfaces, as custom property names.
 * @returns The backgrounds to measure against (`under` is the surface a translucent one is over), or the reason none can be.
 */
export const backgroundsOf = (
  source: Source,
  surfaces: readonly string[],
): { backgrounds: Array<{ value: unknown; under?: unknown }> } | string => {
  const tokens = surfaceTokens(surfaces);
  let result:
    { backgrounds: Array<{ value: unknown; under?: unknown }> } | string =
    "no background color is set on the node or the root";

  if (source.kind === "unknown") {
    result = source.reason;
  } else if (source.kind === "value") {
    result = {
      backgrounds:
        tokens.length > 0
          ? tokens.map((under) => ({ value: source.value, under }))
          : [{ value: source.value }],
    };
  } else if (tokens.length > 0) {
    result = { backgrounds: tokens.map((token) => ({ value: token })) };
  }

  return result;
};
