import {
  pressHandlers,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { cloneElement, isValidElement, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { button } from "./button.block.native";
import type {
  ButtonAlign,
  ButtonSize,
  ButtonVariant,
  ButtonWidth,
} from "./button";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type {
  ButtonAlign,
  ButtonSize,
  ButtonVariant,
  ButtonWidth,
} from "./button";

export interface ButtonProps extends Omit<
  PressableProps,
  "style" | "children"
> {
  /** Controls the color/style treatment; defaults to primary */
  variant?: ButtonVariant;
  /** Controls the size; defaults to md */
  size?: ButtonSize;
  /** "wide" gives the button a floor of 8.25rem so a short label does not shrink it, for answers set side by side; defaults to "auto", which sizes to the label */
  width?: ButtonWidth;
  /** Where the label sits when the button is wider than it: "center" (the default) or "start", for a button that fills a menu row */
  align?: ButtonAlign;
  /** Shows a spinner and blocks presses while an action is in flight */
  loading?: boolean;
  /** Renders the button as a square icon-only control; give it an `accessibilityLabel` */
  iconOnly?: boolean;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof button>;
  /** Button label/content: text, or an icon */
  children?: ReactNode;
}

/**
 * The React Native renderer of Button: the same block as the web one, with the same `variant`, `size`,
 * `loading` and `iconOnly` props. There is no `asChild` on native. The block's `hitSlop` brings a small button
 * to a 44 dp target; one you pass replaces it. While it is pressed, a layer in the label's color covers the
 * whole button, as the web's state layer does.
 */
export const Button = ({
  variant = "primary",
  size = "md",
  width = "auto",
  align = "center",
  loading = false,
  iconOnly = false,
  disabled,
  style,
  styles,
  children,
  ...rest
}: ButtonProps) => {
  const [rootProps, childProps] = useBlock(
    button,
    {
      [variant]: true,
      [size]: true,
      wide: width === "wide",
      alignStart: align === "start",
      loading,
      disabled: !!disabled,
      iconOnly,
    },
    {
      style,
      styles,
      // The block's own press, hover and focus handlers track its states; the consumer's are called after them,
      // not replaced by the spread of `rootProps` below.
      handlers: pressHandlers(rest),
      hitSlop: rest.hitSlop,
    },
  );
  const { color } = StyleSheet.flatten(rootProps.style) as TextStyle;
  // Raw text must sit inside a `Text` on native, and a label that is an array (`Delete {count}`), a number or a
  // `FormattedMessage` renders text, so the label is a `Text`; only an icon-only button's element goes in a `View`.
  const Label =
    iconOnly && typeof children !== "string" && typeof children !== "number"
      ? View
      : Text;
  // A native icon has no text color to inherit (the web's takes the label's `currentColor`), so an icon-only
  // button's element that sets no `color` of its own is given the label's. Text takes it from the `Text`.
  const content =
    Label === View &&
    isValidElement<{ color?: string }>(children) &&
    children.props.color === undefined
      ? cloneElement(children, { color: color as string | undefined })
      : children;

  return (
    <Pressable {...rest} {...rootProps} disabled={disabled || loading}>
      {/* the pressed layer: first, so the label is drawn over it */}
      <View {...childProps("pressedLayer")} />
      {loading && (
        <ActivityIndicator {...childProps("spinner")} color={color} />
      )}
      <Label {...childProps("label")}>{content}</Label>
    </Pressable>
  );
};
