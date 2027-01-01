import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import {
  ActivityIndicator,
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { spinner } from "./spinner.block.native";
import type { SpinnerSize } from "./spinner";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { SpinnerSize } from "./spinner";

export interface SpinnerProps extends Omit<ViewProps, "style" | "children"> {
  /** Controls the size; defaults to md */
  size?: SpinnerSize;
  /** Accessible label announced to screen readers while loading */
  label?: string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof spinner>;
}

/**
 * The React Native renderer of Spinner: the platform's `ActivityIndicator`, in the block's ring color, at the
 * ring's size: "large" for lg, and "small" in a 16 dp box for sm and a 24 dp one for md, scaled to fill it. The
 * ring and its rotation are the web's; native turns its own indicator.
 */
export const Spinner = ({
  size = "md",
  label = "Loading...",
  style,
  styles,
  ...rest
}: SpinnerProps) => {
  const [rootProps, childProps] = useBlock(
    spinner,
    { [size]: true },
    { style, styles },
  );
  const { borderTopColor } = StyleSheet.flatten(
    childProps("circle").style,
  ) as ViewStyle;

  return (
    <View
      {...rest}
      {...rootProps}
      accessible
      role="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
    >
      <ActivityIndicator
        {...childProps("indicator")}
        size={size === "lg" ? "large" : "small"}
        color={borderTopColor as string}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    </View>
  );
};
