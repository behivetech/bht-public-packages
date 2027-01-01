import type {
  PressableProps,
  ScrollViewProps,
  TextInputProps,
  TextProps,
  ViewProps,
} from "react-native";
import type { NativeProps } from "./native-types.js";

/*
 * `NativeProps.style` is `readonly object[]`, which the `style` prop of React Native's `View`, `Text`,
 * `Pressable`, `ScrollView` and `TextInput` accepts, but the accessibility props `useBlock` adds (`role`,
 * `accessibilityState`, ...) are typed by the block core, not by React Native's own prop types. These narrow
 * the props for one component each, with no change to them at run time.
 */

/** `NativeProps` as the props of a `View`. */
export const viewProps = (props: NativeProps): ViewProps =>
  props as unknown as ViewProps;

/** `NativeProps` as the props of a `Text`. */
export const textProps = (props: NativeProps): TextProps =>
  props as unknown as TextProps;

/** `NativeProps` as the props of a `Pressable`. */
export const pressableProps = (props: NativeProps): PressableProps =>
  props as unknown as PressableProps;

/** `NativeProps` as the props of a `ScrollView`: its `style` is the scroll view's own box, not its content's. */
export const scrollViewProps = (props: NativeProps): ScrollViewProps =>
  props as unknown as ScrollViewProps;

/** `NativeProps` as the props of a `TextInput`. */
export const textInputProps = (props: NativeProps): TextInputProps =>
  props as unknown as TextInputProps;
