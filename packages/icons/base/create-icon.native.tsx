import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import {
  Children,
  Fragment,
  createElement,
  isValidElement,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Mask,
  Path,
  Polygon,
  Polyline,
  RadialGradient,
  Rect,
  Stop,
  Symbol as SvgSymbol,
  Use,
  type SvgProps,
} from "react-native-svg";
import { icon } from "./icon.block.native";
import type { IconSize } from "./create-icon";

// The type the web renderer owns, re-exported so the native entry declares the same name. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { IconSize } from "./create-icon";

export interface IconBaseProps extends Omit<
  SvgProps,
  "style" | "children" | "color" | "ref"
> {
  /** Controls width/height; defaults to md */
  size?: IconSize;
  /** The icon's color; defaults to the on-surface color. The web icon takes the color of the text around it instead. */
  color?: string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /**
   * Accessible name of the icon. When set the icon is exposed as an image with this name; without it (and
   * without `aria-label` or `accessibilityLabel`) the icon is decorative and hidden from assistive technology.
   * Pass an already translated string.
   */
  titleAccess?: string;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof icon>;
}

export type IconComponent = (props: IconBaseProps) => ReactNode;

/**
 * The svg shapes a glyph is made of, by the tag its web markup uses. The geometry of an icon package is written once, as
 * `<path d="..." />` elements; here each one is drawn by the react-native-svg component of the same name.
 */
// One entry per element the icon generator accepts (`ELEMENTS` in generators/icon/svg.ts); a test fails when the two differ.
const SHAPES: Record<string, ComponentType<Record<string, unknown>>> = {
  circle: Circle,
  clipPath: ClipPath,
  defs: Defs,
  ellipse: Ellipse,
  g: G,
  line: Line,
  linearGradient: LinearGradient,
  mask: Mask,
  path: Path,
  polygon: Polygon,
  polyline: Polyline,
  radialGradient: RadialGradient,
  rect: Rect,
  stop: Stop,
  symbol: SvgSymbol,
  use: Use,
};

/** Rebuilds a glyph's web elements (and fragments of them) as react-native-svg elements. */
const toNativeShapes = (node: ReactNode): ReactNode =>
  Children.map(node, (child) => {
    let result: ReactNode = child;

    if (isValidElement(child)) {
      const { children, ...props } = (
        child as ReactElement<{
          children?: ReactNode;
        }>
      ).props;
      const shape = typeof child.type === "string" ? SHAPES[child.type] : null;

      if (child.type === Fragment) {
        result = toNativeShapes(children);
      } else if (shape) {
        result = createElement(
          shape,
          { ...props, key: child.key },
          toNativeShapes(children),
        );
      }
    }

    return result;
  });

/**
 * The React Native renderer of `createIcon`: the same glyph geometry as the web one, drawn with react-native-svg.
 * The stroke is the icon's `color` (the on-surface color unless set), the size comes from the block's `size`
 * variants, and `titleAccess` is the accessible name, since native has no svg `<title>`. `aria-labelledby` reaches
 * Android as `accessibilityLabelledBy`; iOS cannot label by reference.
 *
 * @param displayName The component's name in devtools, e.g. `CheckIcon`
 * @param children The svg's geometry: one element or a fragment of them, on a 24 by 24 grid
 * @returns A component taking `IconBaseProps`
 */
export function createIcon(
  displayName: string,
  children: ReactNode,
): IconComponent {
  const shapes = toNativeShapes(children);
  const Component = ({
    size = "md",
    color,
    style,
    styles,
    titleAccess,
    ...rest
  }: IconBaseProps) => {
    // The `color` prop comes last in the style, after the consumer's: Svg hands its style to the group around the
    // shapes, where the color is the one their `currentColor` reads, so it must be the color that is drawn.
    const [rootProps] = useBlock(
      icon,
      { [size]: true },
      { style: color === undefined ? style : [style, { color }], styles },
    );
    // `||`, as on the web: an empty string is no name.
    const name =
      titleAccess || rest["aria-label"] || rest.accessibilityLabel || "";
    const labelledBy = rest["aria-labelledby"];
    const isLabelled = name !== "" || Boolean(labelledBy);
    // Svg does not flatten an array style, so a size in it would be lost: the block's props go on with a flat one.
    const flatStyle = StyleSheet.flatten(
      rootProps.style as StyleProp<TextStyle>,
    );
    const flatRoot = { ...rootProps, style: flatStyle };
    // Named, it is an image; unnamed, it is decorative and left out of the accessibility tree.
    const accessibleProps = isLabelled
      ? {
          accessible: true,
          role: "img" as const,
          accessibilityLabel: name === "" ? undefined : name,
          // Android only: iOS has no label-by-reference, so there an icon named only by `aria-labelledby` is an unnamed image.
          accessibilityLabelledBy: labelledBy,
        }
      : {
          accessibilityElementsHidden: true,
          importantForAccessibility: "no-hide-descendants" as const,
        };

    return (
      <Svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        {...rest}
        {...accessibleProps}
        {...flatRoot}
        // the prop, else the block's color (the on-surface token, or one a `styles` override or `style` sets)
        color={flatStyle?.color}
      >
        {shapes}
      </Svg>
    );
  };

  Component.displayName = displayName;
  return Component;
}
