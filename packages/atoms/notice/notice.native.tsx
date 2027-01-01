import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { cloneElement, isValidElement, type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { notice } from "./notice.block.native";
import { TONE_KEYS } from "./tone-keys";
import type { NoticeTone } from "./notice";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { NoticeTone } from "./notice";

export interface NoticeProps extends Omit<ViewProps, "style" | "children"> {
  /** Sets the tone stripe and the default live-region role: "info", "success", "warning" or "error"; defaults to "info" */
  tone?: NoticeTone;
  /** Optional bold headline above the message */
  title?: ReactNode;
  /** Leading icon that repeats the tone, so color never carries the meaning alone; decorative, so it is hidden from assistive technology */
  icon?: ReactNode;
  /** Shows a dismiss button that calls this when pressed; omit for a notice that stays. The button shows only with `dismissLabel` too, so it is never unnamed */
  onDismiss?: () => void;
  /** Accessible name of the dismiss button, for example "Dismiss"; needed with `onDismiss` */
  dismissLabel?: string;
  /**
   * Live-region role. Defaults to "alert" for the error tone, which interrupts
   * the reader, and "status" for the others, which waits its turn. Pass
   * "none" for a notice that is already on the page when it loads.
   */
  role?: "alert" | "status" | "none";
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof notice>;
  /** The message */
  children?: ReactNode;
}

/** The dismiss button's mark: a symbol, not text, since the button is named by `dismissLabel`. */
const DISMISS_GLYPH = "✕";

/**
 * The React Native renderer of Notice: the same block as the web one, with the same props. The title and the
 * message sit in `Text` (any node, including a `FormattedMessage`, is safe there), the icon is hidden from
 * assistive technology, and the live region is `role` plus, on Android, `accessibilityLiveRegion`. The dismiss
 * control is a `Pressable` with a text mark in place of the web's Button and close icon.
 */
export const Notice = ({
  tone = "info",
  title,
  icon,
  onDismiss,
  dismissLabel,
  role,
  style,
  styles,
  children,
  ...rest
}: NoticeProps) => {
  const [rootProps, childProps] = useBlock(
    notice,
    { [TONE_KEYS[tone]]: true },
    { style, styles },
  );
  // The role is chosen from the tone unless the caller says otherwise.
  const defaultRole = tone === "error" ? "alert" : "status";
  const liveRole = role ?? defaultRole;
  const liveProps =
    liveRole === "none"
      ? {}
      : {
          role: liveRole,
          accessibilityLiveRegion:
            liveRole === "alert" ? ("assertive" as const) : ("polite" as const),
        };

  // A native icon has no text color to inherit (the web's takes the tone's `currentColor`), so an element that
  // sets no `color` of its own is given the tone's. Text takes it from the `Text` around it.
  const { color: tint } = StyleSheet.flatten(childProps("icon").style) as {
    color?: string;
  };
  const tinted =
    isValidElement<{ color?: string }>(icon) && icon.props.color === undefined
      ? cloneElement(icon, { color: tint })
      : icon;

  return (
    <View {...rest} {...rootProps} {...liveProps}>
      {icon !== undefined && (
        <Text
          {...childProps("icon")}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {tinted}
        </Text>
      )}
      <View {...childProps("body")}>
        {title !== undefined && (
          <Text {...childProps("title")} role="heading">
            {title}
          </Text>
        )}
        <Text {...childProps("message")}>{children}</Text>
      </View>
      {onDismiss !== undefined && dismissLabel !== undefined && (
        <Pressable
          {...(childProps("dismiss") as unknown as PressableProps)}
          role="button"
          accessibilityLabel={dismissLabel}
          onPress={onDismiss}
        >
          <Text {...childProps("dismissMark")} accessibilityElementsHidden>
            {DISMISS_GLYPH}
          </Text>
        </Pressable>
      )}
    </View>
  );
};
