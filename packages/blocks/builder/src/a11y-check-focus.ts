import {
  colorReader,
  contrastRatio,
  type Measured,
  type Theme,
  DEFAULT_THEME,
  nativeTheme,
  schemeOf,
} from "./a11y-color.js";
import { backgroundsOf, sourceOf, type Platform } from "./a11y-background.js";
import type { NodeFacts } from "./a11y-facts.js";
import { isInteractive } from "./a11y-interactive.js";
import { onPlatform, type Finding } from "./a11y-finding.js";
import { has, pxOf } from "./a11y-length.js";
import { BOX_PSEUDOS, boxOf, flatOf, generatesBox } from "./a11y-pseudo.js";
import { isNode } from "./native-pieces.js";
import type { Node } from "./partition.js";
import {
  A11Y_THRESHOLDS,
  type ColorScheme,
  COLOR_SCHEMES,
} from "./constants.js";

/*
 * `a11y/focus-visible` and `a11y/contrast-focus` (contract 7.4): every node with an interactive role shows where
 * the keyboard is, and the focus ring itself is seen against the node's background.
 */

/** CSS's `medium` outline width. */
const MEDIUM_PX = 3;

/** What native counts as a visible change of focus: an outline, a border color, a background or the opacity (contract 7.4). */
const NATIVE_FOCUS_KEYS = [
  "outlineColor",
  "outlineWidth",
  "outlineStyle",
  "outlineOffset",
  "borderColor",
  "borderTopColor",
  "borderRightColor",
  "borderBottomColor",
  "borderLeftColor",
  "backgroundColor",
  "opacity",
];

const entryOf = (states: Node, name: string): Node =>
  isNode(states[name]) ? (states[name] as Node) : {};

/** The first length (`2px`, `0.125rem`) written in a CSS `outline` shorthand, in px. */
const lengthIn = (text: unknown): number | undefined => {
  const written = typeof text === "string" ? text : "";
  // a bare 0 is a width of nothing
  const found = /(?:^|\s)0(?:\s|$)/.test(written)
    ? "0"
    : /-?\d*\.?\d+(?:px|rem)/.exec(written)?.[0];

  return found === "0" ? 0 : pxOf(found);
};

/** The outline styles that draw a line; CSS's initial `outline-style` is `none`, so a ring with no style draws nothing. */
const DRAWN_STYLE =
  /\b(solid|dashed|dotted|double|groove|ridge|inset|outset|auto)\b/;

/**
 * Whether an outline block (a `focusVisible` state, or what a `:focus-visible` selector of `web` writes) draws a
 * visible ring: 2 px or more, with a style that draws (`solid`, `dashed`, ...; not `none` or `hidden`, and not
 * missing, since CSS's default style is `none`). The width and the style may come from the block, from its
 * shorthand, or from the node's own style (`base`: a base `outlineStyle: "solid"` is a valid pattern). A
 * shorthand with no length is CSS's default `medium` (3 px).
 */
const drawsRing = (block: Node, base: Node): boolean => {
  const shorthand =
    typeof block.outline === "string" ? block.outline : undefined;
  const width =
    pxOf(block.outlineWidth) ??
    lengthIn(shorthand) ??
    (shorthand === undefined ? undefined : MEDIUM_PX) ??
    pxOf(base.outlineWidth);
  // the `outline` shorthand resets the style to none: with it, only its own keyword counts, never the node's
  const style =
    shorthand !== undefined
      ? (DRAWN_STYLE.exec(shorthand)?.[0] ?? "")
      : typeof block.outlineStyle === "string"
        ? block.outlineStyle
        : typeof base.outlineStyle === "string"
          ? base.outlineStyle
          : "";

  return (
    width !== undefined &&
    width >= A11Y_THRESHOLDS.focusOutlinePx &&
    DRAWN_STYLE.test(style)
  );
};

/** The pseudo-element a selector ends in (`&:focus-visible::after` gives `after`), or `undefined`. */
const pseudoOf = (selector: string): string | undefined =>
  /::([a-z-]+)\s*$/.exec(selector)?.[1];

/**
 * Whether a selector of the `web` hatch draws a visible ring on `:focus-visible`. A selector that ends in a
 * pseudo-element counts only for `::before` and `::after`, and only when that pseudo-element is generated (it has
 * a `content`, in the block or in the node's `&::<name>` block or `pseudo.<name>` entry, and is not `display: none`).
 */
const webSelectorOutlines = (node: NodeFacts): boolean =>
  Object.entries(node.web).some(([selector, block]) => {
    const pseudo = pseudoOf(selector);
    const drawn =
      pseudo === undefined ||
      ((BOX_PSEUDOS as readonly string[]).includes(pseudo) &&
        generatesBox(
          boxOf(node, pseudo as (typeof BOX_PSEUDOS)[number], flatOf(block)),
        ));

    return (
      selector.includes(":focus-visible") &&
      isNode(block) &&
      drawn &&
      drawsRing(block, node.style)
    );
  });

/**
 * The pseudo-element of the node's `focusVisible` state that draws a visible ring (a ring drawn around a card on an
 * `::after` cover, `states.focusVisible.pseudo.after`), flattened with its `web` declarations, or `undefined`. The
 * pseudo-element is its own box, so the ring is read from its entry alone: the node's own style is not its base.
 * Only `before` and `after` count, and only one the browser generates: a `content` other than `none` or `normal`
 * set on the state's entry, on the node's `pseudo.<name>` entry or in its `&::<name>` block of `web`, and not
 * `display: none` (without `content` the pseudo-element has no box, so the ring shows nothing).
 */
const pseudoRing = (node: NodeFacts): Node | undefined => {
  const pseudo = entryOf(node.states, "focusVisible").pseudo;

  return BOX_PSEUDOS.flatMap((name) => {
    const entry = flatOf(isNode(pseudo) ? pseudo[name] : undefined);

    return generatesBox(boxOf(node, name, entry)) && drawsRing(entry, {})
      ? [entry]
      : [];
  })[0];
};

/** Whether the node's `focusVisible` state draws a visible ring of 2 px or more, on itself or on one of its pseudo-elements, or a `web` selector does (web). */
export const webFocusVisible = (node: NodeFacts): boolean =>
  drawsRing(entryOf(node.states, "focusVisible"), node.style) ||
  pseudoRing(node) !== undefined ||
  webSelectorOutlines(node);

/** Whether the node's `focusVisible` state (universal, or the `native` hatch's) changes how it looks (native). */
const nativeFocusVisible = (node: NodeFacts): boolean =>
  [
    entryOf(node.states, "focusVisible"),
    entryOf(node.native.states as Node, "focusVisible"),
  ].some((entry) => NATIVE_FOCUS_KEYS.some((key) => has(entry, key)));

/** The finding for a ring below 3:1 in a scheme, if it is. */
const ringContrast = (
  path: string,
  pair: { a: Measured; b: Measured },
  scheme: string,
): Finding[] => {
  const ratio = contrastRatio(pair.a.hex, pair.b.hex);

  return ratio >= A11Y_THRESHOLDS.focusContrast
    ? []
    : [
        {
          id: "a11y/contrast-focus",
          level: "error",
          path,
          message: `the focus ring ${pair.a.name} (${pair.a.hex}) on ${pair.b.name} (${pair.b.hex}) is ${ratio.toFixed(2)}:1 in the ${scheme}, under the ${A11Y_THRESHOLDS.focusContrast}:1 that WCAG 2.2 AA needs`,
        },
      ];
};

/** The finding for a ring that cannot be measured in a scheme. */
const unknownRing = (
  path: string,
  scheme: ColorScheme,
  reason: string,
): Finding => ({
  id: "a11y/contrast-unknown",
  level: "warning",
  path,
  message: `the focus ring cannot be compared with its background in the ${scheme} scheme: ${reason}`,
});

/** The page surface a ring outside the node is seen against when the package declares none: the `surface` token. */
const DEFAULT_SURFACE = ["md-sys-color-surface"];

/**
 * The contrast of the focus ring, in each scheme. A ring drawn inside the node (a negative `outlineOffset`) is
 * seen against what is behind the node, resolved as the text check does (its own background, else the root's,
 * else the declared surfaces; `transparent` and a color written in the platform's own hatch read the same, and the
 * platform is `rest.platform`: `web` reads the `web` hatch, native the `native` hatch, each over the base
 * style); a ring drawn outside it (offset 0 or more, the usual ring) sits on whatever the node is placed on,
 * which is the package's declared surfaces, else the page surface token (`surface`). A ring or a background
 * that cannot be measured, or an offset that cannot be read, is a warning.
 */
const ringFindings = (
  path: string,
  node: NodeFacts,
  rest: {
    root: NodeFacts;
    surfaces: readonly string[];
    theme: Theme;
    platform: Platform;
  },
): Finding[] => {
  const colorOf = colorReader(rest.theme);
  const own = entryOf(node.states, "focusVisible");
  // a ring drawn by a pseudo-element of the state is measured where it is drawn, when the node draws none itself
  const focus =
    drawsRing(own, node.style) || pseudoRing(node) === undefined
      ? own
      : (pseudoRing(node) as Node);
  const ring = focus.outlineColor;
  const offset =
    focus.outlineOffset === undefined ? 0 : pxOf(focus.outlineOffset);
  const inside = (offset ?? 0) < 0;
  const behind = inside
    ? backgroundsOf(
        sourceOf([node, rest.root], "backgroundColor", rest.platform),
        rest.surfaces,
      )
    : {
        backgrounds: (rest.surfaces.length > 0
          ? rest.surfaces
          : DEFAULT_SURFACE
        ).map((name) => ({
          value: { name } as unknown,
          under: undefined as unknown,
        })),
      };
  let findings: Finding[] = [];

  if (ring !== undefined && offset === undefined) {
    findings = [
      {
        id: "a11y/contrast-unknown",
        level: "warning",
        path,
        message:
          "the focus ring's outlineOffset cannot be read, so it is not known whether the ring sits on the node or outside it",
      },
    ];
  } else if (ring !== undefined) {
    findings = COLOR_SCHEMES.flatMap((scheme) => {
      const a = colorOf(ring, scheme);

      return typeof behind === "string"
        ? [unknownRing(path, scheme, behind)]
        : behind.backgrounds.flatMap(({ value, under }) => {
            const surface =
              under === undefined ? undefined : colorOf(under, scheme);
            const b = colorOf(
              value,
              scheme,
              surface?.kind === "color" ? surface : undefined,
            );

            return a.kind === "color" && b.kind === "color"
              ? ringContrast(path, { a, b }, schemeOf(scheme, rest.theme))
              : [
                  unknownRing(
                    path,
                    scheme,
                    [a, b].flatMap((c) =>
                      c.kind === "unknown" ? [c.reason] : [],
                    )[0] ?? "",
                  ),
                ];
          });
    });
  }

  return findings;
};

/**
 * The ring's findings for each platform that reads it: the web with the package's declared theme and its `web`
 * background, native (which sees a brand table, never an inline theme) with the registry's values and its `native` background, and
 * one pass when the two are the same.
 */
const ringsOf = (
  path: string,
  node: NodeFacts,
  rest: {
    root: NodeFacts;
    surfaces: readonly string[];
    theme: Theme;
    native: boolean;
  },
): Finding[] => {
  const web = ringFindings(path, node, { ...rest, platform: "web" });
  let findings = web;

  if (rest.native) {
    // native reads the registry's values (a brand's, when the app gives the runtime one) and its own background (the `native` hatch over the base)
    const onNative = ringFindings(path, node, {
      ...rest,
      theme: nativeTheme(rest.theme),
      platform: "native",
    });

    findings =
      JSON.stringify(web) === JSON.stringify(onNative)
        ? web
        : [...onPlatform(web, "the web"), ...onPlatform(onNative, "native")];
  }

  return findings;
};

/**
 * The focus findings of one node. Only a node with an interactive role is checked: its `focusVisible` state must
 * be an outline of 2 px or more on the web (on the node, on a `pseudo` of the state, or a `web` selector that
 * outlines `:focus-visible`) and a visible
 * change on native, and its ring must contrast 3:1 with the background.
 *
 * @param path The node's key path.
 * @param node The node.
 * @param root The root, whose background a child without its own sits on.
 * @param where What the package declares of the node: whether native is checked, whether the web renders it as
 * another component (`webComponent`, which draws its own focus ring, so the web rule is not asked of the block),
 * and the surfaces it sits on.
 */
export const focusFindings = (
  path: string,
  node: NodeFacts,
  root: NodeFacts,
  where: {
    native?: boolean;
    webComponent?: boolean;
    surfaces?: readonly string[];
    theme?: Theme;
  } = {},
): Finding[] => {
  const {
    native = true,
    webComponent = false,
    surfaces = [],
    theme = DEFAULT_THEME,
  } = where;
  const role = node.a11y.role;
  const missing = [
    ...(webComponent || webFocusVisible(node)
      ? []
      : [
          "the web needs a focusVisible state with an outlineWidth of 2 px or more (on the node or on a pseudo of the state), or a web selector that outlines :focus-visible",
        ]),
    ...(!native || nativeFocusVisible(node)
      ? []
      : [
          "native needs a focusVisible state that changes the outline, a border color, the background or the opacity",
        ]),
  ];

  return isInteractive(role)
    ? [
        ...missing.map((message) => ({
          id: "a11y/focus-visible",
          level: "error" as const,
          path,
          message: `the ${String(role)} has no visible focus style: ${message}`,
        })),
        ...ringsOf(path, node, { root, surfaces, theme, native }),
      ]
    : [];
};
