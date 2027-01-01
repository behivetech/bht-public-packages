import { isInteractive } from "./a11y-interactive.js";
import type { NodeFacts } from "./a11y-facts.js";
import type { Finding } from "./a11y-finding.js";
import { boxOf, generatesBox } from "./a11y-pseudo.js";
import { has, pxOf } from "./a11y-length.js";
import type { Node } from "./partition.js";
import { A11Y_THRESHOLDS } from "./constants.js";

/*
 * `a11y/target-size-native`, `a11y/target-size-web` and `a11y/target-size-unknown` (contract 7.4): the size of
 * what a person has to hit. Native: the larger of `minHeight` and `height` (and of the widths) plus twice the
 * `hitSlop`, 44 dp. Web: the node's size or the `::before` hit area (the `pseudo.before` entry, or a `web` block of `&::before`; counted only when it is drawn: `content` set, not `display: none`, `position` absolute or fixed), 24 px (WCAG 2.5.8).
 */

const AXES = [
  { axis: "height", keys: ["minHeight", "height"], sides: ["top", "bottom"] },
  { axis: "width", keys: ["minWidth", "width"], sides: ["left", "right"] },
] as const;

/** The largest length among `keys` of `from`, or `undefined` when none can be read. */
const largest = (from: Node, keys: readonly string[]): number | undefined => {
  const sizes = keys.flatMap((key) => {
    const size = has(from, key) ? pxOf(from[key]) : undefined;

    return size === undefined ? [] : [size];
  });

  return sizes.length > 0 ? Math.max(...sizes) : undefined;
};

/** The `hitSlop` of a node on one axis: a number counts on both sides of both axes, a box by its sides (contract 7.4: twice a number). */
const slopOf = (node: NodeFacts, sides: readonly string[]): number => {
  const slop = node.native.hitSlop;
  const box = typeof slop === "object" && slop !== null ? (slop as Node) : {};

  return typeof slop === "number"
    ? 2 * slop
    : sides.reduce((sum, side) => sum + (Number(box[side]) || 0), 0);
};

/** The native size of the node on an axis, with its hit slop, or `undefined` with no size to read. */
const nativeSize = (
  node: NodeFacts,
  axis: (typeof AXES)[number],
): number | undefined => {
  const size = largest({ ...node.style, ...node.native }, axis.keys);

  return size === undefined ? undefined : size + slopOf(node, axis.sides);
};

/** The `position` values that take a box out of the flow, so it can extend past the node it belongs to. */
const OUT_OF_FLOW = ["absolute", "fixed"];

/**
 * The `::before` hit area of a node, written as its `&::before` block of `web`, its `pseudo.before` entry, or both
 * (one pseudo-element, the later winning a property), or `undefined`. It counts only when the browser draws it and
 * it can extend past the node: a `content` other than `none` or `normal`, no `display: none` or `visibility: hidden`, no `pointer-events: none` (it takes no pointer), and a `position` of
 * `absolute` or `fixed` (an in-flow box is part of the node's own size, not a larger area around it). This is how
 * the registry's hit areas are written.
 */
const hitArea = (node: NodeFacts): Node | undefined => {
  const box = boxOf(node, "before");
  const position = typeof box.position === "string" ? box.position.trim() : "";

  const inert =
    typeof box.pointerEvents === "string" &&
    box.pointerEvents.trim().toLowerCase() === "none";

  return generatesBox(box) && !inert && OUT_OF_FLOW.includes(position)
    ? box
    : undefined;
};

/** The web size on an axis: the node's own, or the `::before` hit area's (`pseudo.before`, or a `&::before` block of `web`) when that is larger. */
const webSize = (
  node: NodeFacts,
  axis: (typeof AXES)[number],
): number | undefined => {
  const own = largest(node.style, axis.keys);
  const area = hitArea(node);
  const drawn = area === undefined ? undefined : largest(area, axis.keys);
  const sizes = [own, drawn].flatMap((size) =>
    size === undefined ? [] : [size],
  );

  return sizes.length > 0 ? Math.max(...sizes) : undefined;
};

const tooSmall = (
  id: string,
  path: string,
  detail: { axis: string; size: number; min: number; unit: string },
): Finding => ({
  id,
  level: "error",
  path,
  message: `the ${detail.axis} of the target is ${detail.size}${detail.unit}, under the ${detail.min}${detail.unit} minimum`,
});

/**
 * The target-size findings of one node with an interactive role.
 *
 * @param path The node's key path.
 * @param node The node.
 * @param native Whether the file ships a native module; a web-only package has no native target to size.
 * @param webComponent Whether the web renders the node as another component (the package's `webComponent`
 * declaration), which sizes its own target: the web size is not asked of the block.
 */
export const targetFindings = (
  path: string,
  node: NodeFacts,
  native = true,
  webComponent = false,
): Finding[] => {
  const role = node.a11y.role;
  const nativeSizes = AXES.map((axis) => ({
    axis,
    size: nativeSize(node, axis),
  }));
  const web = AXES.map((axis) => ({ axis, size: webSize(node, axis) }));
  const unknown = (platform: string, sizes: typeof nativeSizes): Finding[] =>
    sizes.every(({ size }) => size === undefined)
      ? [
          {
            id: "a11y/target-size-unknown",
            level: "warning",
            path,
            message: `the size of the target on ${platform} cannot be read: set minHeight and minWidth`,
          },
        ]
      : [];
  const small = (
    id: string,
    sizes: typeof nativeSizes,
    min: number,
    unit: string,
  ) =>
    sizes.flatMap(({ axis, size }) =>
      size !== undefined && size < min
        ? [tooSmall(id, path, { axis: axis.axis, size, min, unit })]
        : [],
    );

  return isInteractive(role)
    ? [
        ...(native
          ? small(
              "a11y/target-size-native",
              nativeSizes,
              A11Y_THRESHOLDS.nativeTargetDp,
              "dp",
            )
          : []),
        ...(webComponent
          ? []
          : small(
              "a11y/target-size-web",
              web,
              A11Y_THRESHOLDS.webTargetPx,
              "px",
            )),
        ...(native ? unknown("native", nativeSizes) : []),
        ...(webComponent ? [] : unknown("the web", web)),
      ]
    : [];
};
