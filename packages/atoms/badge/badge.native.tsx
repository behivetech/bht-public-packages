import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from "react-native";
import { badge } from "./badge.block.native";
import type { BadgeSize, BadgeVariant } from "./badge";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { BadgeSize, BadgeVariant } from "./badge";

export interface BadgeProps extends Omit<TextProps, "style" | "children"> {
  /** Controls the color scheme; defaults to default */
  variant?: BadgeVariant;
  /** Controls the size; defaults to md */
  size?: BadgeSize;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<TextStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof badge>;
  /** Content to render inside the badge */
  children?: ReactNode;
}

/**
 * The React Native renderer of Badge: the same block as the web one, with the same `variant` and `size`. The
 * root is a `Text`, so its font and color reach the content the way they do in CSS.
 */
export const Badge = ({
  variant = "default",
  size = "md",
  style,
  styles,
  children,
  ...rest
}: BadgeProps) => {
  const [rootProps] = useBlock(
    badge,
    { [variant]: true, [size]: true },
    { style, styles },
  );

  return (
    <Text {...rest} {...rootProps}>
      {children}
    </Text>
  );
};
