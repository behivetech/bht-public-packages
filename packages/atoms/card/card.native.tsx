import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { card } from "./card.block.native";
import type { CardPadding } from "./card";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { CardHeadingLevel, CardPadding } from "./card";

export interface CardProps extends Omit<ViewProps, "style"> {
  /** Controls internal padding; defaults to none so consumers opt in. Applies to the body when a header is present. */
  padding?: CardPadding;
  /** Optional icon rendered before the title in the header */
  icon?: ReactNode;
  /** Optional header title; omit along with `icon`/`action` to render no header */
  title?: ReactNode;
  /** Optional content rendered at the end of the header (buttons, menus, a close control, etc.) */
  action?: ReactNode;
  /** Makes the body a pressable tile, for the picker and action-card patterns; a header with no `action` takes the press too, so the whole card is the target (on the web too). Omit for a plain card. */
  onSelect?: (event: GestureResponderEvent) => void;
  /** For a toggle tile: announced as selected. Only meaningful together with `onSelect`. */
  pressed?: boolean;
  /** Keeps the header fixed and lets only the body take the remaining height */
  scrollableBody?: boolean;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof card>;
  /**
   * Card body content. Text you pass straight in (a string or a number, alone or in a list or a fragment) is
   * drawn in a `Text` with the card's text color and the body type. A `Text` of your own cannot inherit them,
   * because React Native has no inheritance: give it its own color.
   */
  children?: ReactNode;
}

const PADDING_KEYS = {
  none: "paddingNone",
  sm: "paddingSm",
  md: "paddingMd",
  lg: "paddingLg",
} as const;

/**
 * The React Native renderer of Card: the same block as the web one, with the same props except
 * `headingLevel` (React Native has one heading role, so the title is a `heading`). Body text given as text is
 * drawn in the card's own `Text`; any other node is rendered as it is.
 */
export const Card = ({
  padding = "none",
  icon,
  title,
  action,
  onSelect,
  pressed,
  scrollableBody = false,
  style,
  styles,
  children,
  ...rest
}: CardProps) => {
  const hasHeader =
    icon !== undefined || title !== undefined || action !== undefined;
  const interactive = onSelect !== undefined;
  const [rootProps, childProps] = useBlock(
    card,
    {
      [PADDING_KEYS[padding]]: true,
      interactive,
      toggledOn: interactive && pressed === true,
      headerPressable: interactive && hasHeader && action === undefined,
      scrollableBody,
    },
    { style, styles },
  );
  // an icon given as text (an emoji) needs a `Text` too; it takes the card's color from the root's text twin
  const IconWrapper = holdsText(icon) ? Text : View;
  // A header with no control of its own passes a press on to the tile, so the whole card is the target. The body
  // stays the one button a screen reader finds.
  const headerPress =
    interactive && action === undefined
      ? {
          onPress: onSelect,
          accessible: false,
          importantForAccessibility: "no" as const,
        }
      : undefined;
  const Header = headerPress ? Pressable : View;
  // Raw text renders only inside a `Text` on native, and nothing inherits the card's color: the card draws it.
  const body = holdsText(children) ? (
    <Text {...childProps("bodyText")}>{children}</Text>
  ) : (
    children
  );

  return (
    <View {...rest} {...rootProps}>
      {hasHeader && (
        <Header {...childProps("header")} {...headerPress}>
          <View {...childProps("heading")}>
            {icon !== undefined && (
              <IconWrapper {...childProps("icon")}>{icon}</IconWrapper>
            )}
            {title !== undefined && (
              <Text {...childProps("title")} role="heading" numberOfLines={1}>
                {title}
              </Text>
            )}
          </View>
          {action !== undefined && (
            <View {...childProps("action")}>{action}</View>
          )}
        </Header>
      )}
      {interactive ? (
        <Pressable
          {...childProps("bodyPadding")}
          role="button"
          accessibilityState={
            pressed === undefined ? undefined : { selected: pressed }
          }
          onPress={onSelect}
        >
          {body}
        </Pressable>
      ) : (
        <View {...childProps("bodyPadding")}>{body}</View>
      )}
    </View>
  );
};
