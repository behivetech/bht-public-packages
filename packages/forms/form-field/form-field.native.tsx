import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { type ReactNode, useEffect, useRef } from "react";
import {
  AccessibilityInfo,
  Platform,
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { formField } from "./form-field.block.native";

export interface FormFieldProps extends Omit<ViewProps, "style" | "children"> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof formField>;
  /** Field label */
  label?: ReactNode;
  /** Supporting hint text; hidden while `error` is present */
  hint?: ReactNode;
  /** Error message; also marks the field as invalid. A screen reader announces it when it appears or changes (a live region on Android; on iOS `announceForAccessibility` when it changes after mount, and only for an error given as text) */
  error?: ReactNode;
  /** Shows a required marker next to the label */
  required?: boolean;
  /** The form control this field wraps */
  children: ReactNode;
}

/**
 * The React Native renderer of FormField: the same block as the web one. React Native has no `htmlFor` or
 * `aria-describedby`, so the label, hint and error are plain text beside the control, and the error is
 * announced as an alert on Android and, on iOS, through `announceForAccessibility` when it changes after the field mounts (a text error only); the
 * control names itself with its own `accessibilityLabel`. The required marker is hidden from screen readers.
 */
export const FormField = ({
  style,
  styles,
  label,
  hint,
  error,
  required,
  children,
  ...rest
}: FormFieldProps) => {
  const [rootProps, childProps] = useBlock(
    formField,
    { error: !!error },
    { style, styles },
  );
  const announced =
    typeof error === "string" || typeof error === "number"
      ? String(error)
      : undefined;

  // The error text last seen. It starts as the one the field mounts with, so that one is never "new": a mounted
  // flag would be set by the first of the two effect runs React's StrictMode makes on mount, and the second run
  // would then announce the error of a field that mounted with one.
  const previous = useRef(announced);

  // iOS has no live region, so a change of the error is spoken. Android's live region speaks it already, and a
  // field that mounts with an error (server-side validation) stays quiet rather than queue one announcement each.
  useEffect(() => {
    if (announced && announced !== previous.current && Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(announced);
    }
    previous.current = announced;
  }, [announced]);

  return (
    <View {...rest} {...rootProps}>
      {label !== undefined && (
        <View {...childProps("labelRow")}>
          <Text {...childProps("label")}>{label}</Text>
          {required && (
            <Text {...childProps("required")} aria-hidden>
              *
            </Text>
          )}
        </View>
      )}
      {children}
      {hint !== undefined && error === undefined && (
        <Text {...childProps("hint")}>{hint}</Text>
      )}
      {error !== undefined && (
        <Text
          {...childProps("error")}
          role="alert"
          accessibilityLiveRegion="assertive"
        >
          {error}
        </Text>
      )}
    </View>
  );
};
