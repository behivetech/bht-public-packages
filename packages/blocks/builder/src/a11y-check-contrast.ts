import {
  backgroundsOf,
  sourceOf,
  type Platform,
  type Source,
} from "./a11y-background.js";
import {
  colorReader,
  DEFAULT_THEME,
  nativeTheme,
  schemeOf,
  contrastRatio,
  type Measured,
  type Theme,
} from "./a11y-color.js";
import type { NodeFacts } from "./a11y-facts.js";
import { onPlatform, type Finding } from "./a11y-finding.js";
import { pxOf } from "./a11y-length.js";
import { isToken } from "./token-value.js";
import {
  A11Y_THRESHOLDS,
  type ColorScheme,
  COLOR_SCHEMES,
} from "./constants.js";

/*
 * `a11y/contrast-text` and `a11y/contrast-unknown` (contract 7.4): the text color of a node (its own, else the
 * root's) against its background (its own, else the root's, else the package's declared surfaces), computed from
 * the tokens for each scheme and read for each platform.
 */

/** What the contrast of a node needs to know beyond the node. */
export interface ContrastContext {
  /** Custom property names of the tokens the block is placed on (the package's `surface`). */
  readonly surfaces: readonly string[];
  /** Whether native is checked too: its colors are the `native` hatch's, else the universal style's; the web's are `web`'s, else the style's. */
  readonly native: boolean;
  /** The token values to measure with: the registry's, with the colors of the package's theme over them. */
  readonly theme: Theme;
  /** Whether the node's color draws a graphic (an icon), held to 3:1 as non-text content, not to the text minimum. */
  readonly graphic: boolean;
}

/** The first of `nodes` that sets `prop` for native: its `native` hatch wins over its style, as the colors do. */
const nativeValue = (nodes: readonly NodeFacts[], prop: string): unknown =>
  nodes
    .map((node) => node.native[prop] ?? node.style[prop])
    .find((value) => value !== undefined);

/** Whether the text is large (contract 7.4), reading the font size and weight from the node, else the root, in the `native` hatch first. */
const isLarge = (nodes: readonly NodeFacts[], theme: Theme): boolean => {
  const size = nativeValue(nodes, "fontSize");
  const raw = nativeValue(nodes, "fontWeight");
  const px = size === undefined ? undefined : pxOf(size);
  const tokenWeight = isToken(raw)
    ? (theme.light as Readonly<Record<string, unknown>>)[raw.name]
    : raw;
  const bold =
    tokenWeight === "bold" || Number(tokenWeight) >= A11Y_THRESHOLDS.boldWeight;

  return (
    px !== undefined &&
    (px >= A11Y_THRESHOLDS.largeTextPx ||
      (bold && px >= A11Y_THRESHOLDS.largeBoldTextPx))
  );
};

const unknown = (path: string, reason: string): Finding => ({
  id: "a11y/contrast-unknown",
  level: "warning",
  path,
  message: `the text color and its background cannot be compared: ${reason}`,
});

/** The finding for one scheme, or none when the pair passes. */
const compare = (
  path: string,
  pair: { text: Measured; background: Measured },
  scheme: string,
  min: { ratio: number; note: string },
): Finding[] => {
  const { text, background } = pair;
  const ratio = contrastRatio(text.hex, background.hex);

  return ratio >= min.ratio
    ? []
    : [
        {
          id: "a11y/contrast-text",
          level: "error",
          path,
          message: `${text.name} (${text.hex}) text on ${background.name} (${background.hex}) is ${ratio.toFixed(2)}:1 in the ${scheme}, under the ${min.ratio}:1 that WCAG 2.2 AA needs${min.note}`,
        },
      ];
};

/** What a text color is measured against: a background, and for a translucent one the surface it is over. */
interface Against {
  readonly text: unknown;
  readonly background: unknown;
  readonly under?: unknown;
  readonly theme: Theme;
}

/** The two colors measured in `scheme`, or why one cannot be. */
const pairOf = (
  values: Against,
  scheme: ColorScheme,
): { text: Measured; background: Measured } | string => {
  const colorOf = colorReader(values.theme);
  const under =
    values.under === undefined ? undefined : colorOf(values.under, scheme);
  const text = colorOf(values.text, scheme);
  const background = colorOf(
    values.background,
    scheme,
    under?.kind === "color" ? under : undefined,
  );

  return text.kind === "color" && background.kind === "color"
    ? { text, background }
    : [text, background]
        .flatMap((color) => (color.kind === "unknown" ? [color.reason] : []))
        .join("; ");
};

/**
 * The findings of a text color and a background that are both values: the comparison in each scheme, and a
 * warning for each scheme where one cannot be measured (once, with no scheme named, when the reason is the same in both).
 */
const measured = (
  path: string,
  values: Against,
  min: { ratio: number; note: string },
): Finding[] => {
  const pairs = COLOR_SCHEMES.map((scheme) => ({
    scheme,
    pair: pairOf(values, scheme),
  }));
  const reasons = pairs.flatMap(({ pair }) =>
    typeof pair === "string" ? [pair] : [],
  );
  const same =
    reasons.length === COLOR_SCHEMES.length && new Set(reasons).size === 1;

  return same
    ? [unknown(path, reasons[0] as string)]
    : pairs.flatMap(({ scheme, pair }) =>
        typeof pair === "string"
          ? [unknown(path, `${pair} (in the ${scheme} scheme)`)]
          : compare(path, pair, schemeOf(scheme, values.theme), min),
      );
};

/** What a platform sees of a node: its text color, its background, and whether the node sets either itself. */
interface Seen {
  readonly text: Source;
  readonly background: Source;
  readonly own: boolean;
}

const seenBy = (
  platform: Platform,
  nodes: readonly NodeFacts[],
  node: NodeFacts,
): Seen => ({
  text: sourceOf(nodes, "color", platform),
  background: sourceOf(nodes, "backgroundColor", platform),
  own: [
    sourceOf([node], "color", platform),
    sourceOf([node], "backgroundColor", platform),
  ].some((source) => source.kind !== "none"),
});

/** The findings of what one platform sees. */
const judge = (
  path: string,
  seen: Seen,
  rest: { isRoot: boolean; large: boolean; context: ContrastContext },
): Finding[] => {
  const { text, background } = seen;
  const against = backgroundsOf(background, rest.context.surfaces);
  const min = rest.context.graphic
    ? {
        ratio: A11Y_THRESHOLDS.graphicContrast,
        note: " for a graphic (WCAG 1.4.11)",
      }
    : {
        ratio: rest.large
          ? A11Y_THRESHOLDS.largeTextContrast
          : A11Y_THRESHOLDS.textContrast,
        note: rest.large ? " for large text" : "",
      };
  let findings: Finding[] = [];

  if ((rest.isRoot || seen.own) && text.kind !== "none") {
    if (text.kind === "unknown") {
      findings = [unknown(path, text.reason)];
    } else if (typeof against === "string") {
      findings = [unknown(path, against)];
    } else {
      findings = against.backgrounds.flatMap((back) =>
        measured(
          path,
          {
            text: text.value,
            background: back.value,
            under: back.under,
            theme: rest.context.theme,
          },
          min,
        ),
      );
    }
  }

  return findings;
};

/**
 * The contrast findings of one node. The root is always checked; a child only when it sets a text color or a
 * background itself (else it is the root's pair again). Nothing is said of a node with no text color anywhere
 * (one that is inherited all the way up is unknown), and a pair that cannot be measured (no background and no
 * declared surface, alpha with nothing under it, a `var()` set in `web`) is a warning.
 *
 * The web and native are read apart: each platform's color or background is its own hatch's (`web`, `native`) when
 * it sets one (a see-through `transparent`, `none` or `inherit` there means the root's or the surface), else the
 * style's; a variant's style color beats the base's hatch color, and inside one layer the hatch wins.
 * When they are the same the node is judged once; when they differ each failure names its platform.
 *
 * @param path The node's key path.
 * @param node The node.
 * @param root The root, whose color and background a child inherits.
 * @param isRoot Whether `node` is the root.
 * @param context The package's declared surfaces, whether native is checked, and whether the node draws a graphic.
 */
export const contrastFindings = (
  path: string,
  node: NodeFacts,
  root: NodeFacts,
  isRoot: boolean,
  context: ContrastContext,
): Finding[] => {
  const nodes = isRoot ? [root] : [node, root];
  const rest = { isRoot, large: isLarge(nodes, context.theme), context };
  // native resolves tokens from the table it ships and a hook to its fallback, so only a brand (which the app hands to the runtime) reaches it
  const nativeRest = {
    ...rest,
    context: { ...context, theme: nativeTheme(context.theme) },
  };
  const web = seenBy("web", nodes, node);
  const native = seenBy("native", nodes, node);
  let findings: Finding[];

  if (
    !context.native ||
    (context.theme === DEFAULT_THEME &&
      JSON.stringify(web) === JSON.stringify(native))
  ) {
    findings = judge(path, web, rest);
  } else {
    const onWeb = judge(path, web, rest);
    const onNative = judge(path, native, nativeRest);
    const same =
      context.theme !== DEFAULT_THEME &&
      JSON.stringify(onWeb) === JSON.stringify(onNative);

    findings = same
      ? onWeb
      : [...onPlatform(onWeb, "the web"), ...onPlatform(onNative, "native")];
  }

  return findings;
};
