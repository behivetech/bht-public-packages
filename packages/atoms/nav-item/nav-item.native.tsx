import {
  holdsText,
  pressHandlers,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { cloneElement, isValidElement, type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { navItem } from "./nav-item.block.native";

export interface NavItemProps extends Omit<
  PressableProps,
  "style" | "children"
> {
  /** Leading icon rendered before the content */
  icon?: ReactNode;
  /** Whether this item represents the current screen: adds the active look and announces the item as selected */
  active?: boolean;
  /** The color of the item's text: `"default"` is the muted navigation color, `"primary"` the link color, for a link in a footer. An active item keeps this color. */
  color?: "default" | "primary";
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof navItem>;
  /** The item's text */
  children?: ReactNode;
}

/**
 * The React Native renderer of NavItem: a pressable with the link role, in the same block as the web one. It
 * takes the web's `icon` and `active` props. There is no `href` and no `asChild` (a native app has no anchor to
 * render or router link to hand the props to): navigate in `onPress`. An item that is `active` is announced as
 * selected, the native counterpart of `aria-current="page"`.
 */
export const NavItem = ({
  icon,
  active = false,
  color = "default",
  style,
  styles,
  children,
  role,
  accessibilityState,
  ...rest
}: NavItemProps) => {
  // the hook's state handlers call the caller's after their own, so neither replaces the other
  const [rootProps, childProps] = useBlock(
    navItem,
    { active, primary: color === "primary", disabled: Boolean(rest.disabled) },
    {
      style,
      styles,
      handlers: pressHandlers(rest),
      hitSlop: rest.hitSlop,
    },
  );
  const IconWrapper = holdsText(icon) ? Text : View;
  // A native icon has no text color to inherit (the web's takes the item's `currentColor`), so an element that
  // sets no `color` of its own is given the item's, which follows `active`. Text takes it from the wrapper.
  const { color: tint } = StyleSheet.flatten(childProps("icon").style) as {
    color?: string;
  };
  const tinted =
    isValidElement<{ color?: string }>(icon) && icon.props.color === undefined
      ? cloneElement(icon, { color: tint })
      : icon;

  return (
    <Pressable
      {...rest}
      {...rootProps}
      // the block says `link`; a caller's role wins over the block's
      role={role ?? rootProps.role}
      accessibilityState={{
        ...accessibilityState,
        selected: active,
        disabled: Boolean(rest.disabled),
      }}
    >
      {icon !== undefined && icon !== null && (
        <IconWrapper {...childProps("icon")}>{tinted}</IconWrapper>
      )}
      <Text {...childProps("label")}>{children}</Text>
    </Pressable>
  );
};
