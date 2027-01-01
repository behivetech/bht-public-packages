import { useEffect, useState } from "react";
import {
  useBlock,
  useReducedMotion,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import {
  Animated,
  Easing,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { skeleton } from "./skeleton.block.native";
import type { SkeletonVariant } from "./skeleton";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { SkeletonVariant } from "./skeleton";

export interface SkeletonProps extends Omit<ViewProps, "style" | "children"> {
  /** The shape it stands in for: a line of "text", a "heading", a block ("rect") or a "circle"; defaults to "text". Size it with `style` (`width`, `height`); text reads only the width */
  variant?: SkeletonVariant;
  /** For the "text" variant: how many lines to draw; the last is shorter. Defaults to 1 */
  lines?: number;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof skeleton>;
}

/** The smallest number of lines `lines` draws. */
const MIN_LINES = 1;
/** One half of the pulse, from full opacity to the dimmest and back (the web's 1.4 s cycle). */
const HALF_PULSE_MS = 700;
/** Native spaces and shortens lines with the root's gap and a `lineShort` box, so no line takes the web's position rules (`notFirst`, `lastOfMany`). */
const SINGLE_LINE = { index: 0, count: 1 };
const DIM_OPACITY = 0.5;

/**
 * The React Native renderer of Skeleton: the same block as the web one. The whole placeholder pulses between full
 * and half opacity, as the web does, and holds still while the device asks for reduced motion. It is decorative and
 * hidden from assistive technology: announce the loading state once, on the region that is loading.
 */
export const Skeleton = ({
  variant = "text",
  lines = MIN_LINES,
  style,
  styles,
  ...rest
}: SkeletonProps) => {
  const [opacity] = useState(() => new Animated.Value(1));
  // The pulse's opacity goes in as the caller's style, which the block appends after its own.
  const [rootProps, childProps] = useBlock(
    skeleton,
    {
      text: variant === "text",
      heading: variant === "heading",
      rect: variant === "rect",
      circle: variant === "circle",
    },
    { style: [style, { opacity }], styles },
  );
  const reduced = useReducedMotion();
  const lineCount =
    variant === "text" ? Math.max(MIN_LINES, Math.floor(lines)) : MIN_LINES;

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;

    opacity.setValue(1);
    if (!reduced) {
      const half = (toValue: number) =>
        Animated.timing(opacity, {
          toValue,
          duration: HALF_PULSE_MS,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        });
      loop = Animated.loop(Animated.sequence([half(DIM_OPACITY), half(1)]));
      loop.start();
    }

    return () => loop?.stop();
  }, [opacity, reduced]);

  return (
    <Animated.View
      {...rest}
      {...rootProps}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {variant === "text" &&
        Array.from({ length: lineCount }, (_, index) =>
          index === lineCount - 1 && lineCount > MIN_LINES ? (
            // the last of several lines is shorter: a narrower box the line fills
            <View key={index} {...childProps("lineShort")}>
              <View {...childProps("line", { position: SINGLE_LINE })} />
            </View>
          ) : (
            <View
              key={index}
              {...childProps("line", { position: SINGLE_LINE })}
            />
          ),
        )}
    </Animated.View>
  );
};
