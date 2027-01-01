import { Button } from "@behivetech/atoms.button";
import { Drawer } from "@behivetech/atoms.drawer";
import { NavItem } from "@behivetech/atoms.nav-item";
import {
  BREAKPOINTS_REM,
  holdsText,
  REM_DP,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { MenuIcon } from "@behivetech/icons.menu";
import { useState, type ReactNode } from "react";
import {
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { siteHeader } from "./site-header.block.native";
import type { SiteHeaderLink } from "./site-header-types";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { SiteHeaderLink, SiteHeaderLinkProps } from "./site-header-types";

export interface SiteHeaderProps extends Omit<ViewProps, "style" | "children"> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** Brand slot at the start of the bar; rendered as given (a string is drawn in a `Text`), so pass your own pressable brand */
  brand: ReactNode;
  /** Navigation links: inline while the window is at least 1024 dp wide (`lg`), in a `Drawer` when narrower */
  links: SiteHeaderLink[];
  /** Optional actions that stay in the bar at every width, e.g. a booking button */
  actions?: ReactNode;
  /** Called when a link is pressed. A native app has no router, so navigate to the link's `href` here; the `Drawer` closes first */
  onLinkPress?: (link: SiteHeaderLink) => void;
  /** Accessible name of the menu button, the navigation landmarks and the Drawer title, already translated */
  menuLabel: string;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof siteHeader>;
}

/** The window width in dp from which the links sit in the bar: the `lg` breakpoint, which the block's container queries name (the web switches on the header's own width). */
const WIDE_WIDTH = (BREAKPOINTS_REM.lg as number) * REM_DP;

/**
 * The React Native renderer of SiteHeader: the same block as the web one. While the window is at least 1024
 * dp wide the links sit inline; narrower, a menu button opens them in a right-hand `Drawer`. The web switches
 * on the header's own width (a container query), which native has no counterpart of, so this follows the
 * window. A link is a `NavItem` with no `href`: pressing it calls `onLinkPress` (and closes the `Drawer`), and
 * the link marked `current` is announced as selected. There is no `linkComponent`.
 *
 * Safe area: the header is the first thing on the screen, so under a transparent status bar pass the top inset
 * of your safe-area library as padding in `style`; the package depends on none.
 */
export const SiteHeader = ({
  brand,
  links,
  actions,
  onLinkPress,
  menuLabel,
  style,
  styles,
  ...rest
}: SiteHeaderProps) => {
  const [rootProps, childProps] = useBlock(siteHeader, {}, { style, styles });
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_WIDTH;
  const ActionsWrapper = holdsText(actions) ? Text : View;

  const closeMenu = () => setIsMenuOpen(false);

  // A menu left open as the window turns wide is closed, so turning back does not reopen it. The width change
  // is noticed while rendering, which React allows for state that follows a prop or a hook's value.
  const [wasWide, setWasWide] = useState(isWide);

  if (wasWide !== isWide) {
    setWasWide(isWide);
    if (isWide) {
      setIsMenuOpen(false);
    }
  }
  const items = (onPressed?: () => void) =>
    links.map((link) => (
      <NavItem
        key={`${link.href}:${link.label}`}
        active={link.current}
        onPress={() => {
          onPressed?.();
          onLinkPress?.(link);
        }}
      >
        {link.label}
      </NavItem>
    ));

  return (
    <View role="banner" {...rest} {...rootProps}>
      <View {...childProps("bar")}>
        {holdsText(brand) ? (
          // one line, cut with an ellipsis when the bar has no room: the menu button keeps its place
          <Text {...childProps("brand")} numberOfLines={1}>
            {brand}
          </Text>
        ) : (
          <View {...childProps("brand")}>{brand}</View>
        )}
        <View {...childProps("end")}>
          {isWide ? (
            <View
              {...childProps("nav")}
              role="navigation"
              accessibilityLabel={menuLabel}
            >
              {items()}
            </View>
          ) : null}
          {actions ? (
            <ActionsWrapper {...childProps("actions")}>
              {actions}
            </ActionsWrapper>
          ) : null}
          {isWide ? null : (
            <View {...childProps("menu")}>
              <Button
                variant="ghost"
                size="lg"
                iconOnly
                accessibilityLabel={menuLabel}
                accessibilityState={{ expanded: isMenuOpen }}
                onPress={() => setIsMenuOpen(true)}
              >
                <MenuIcon />
              </Button>
            </View>
          )}
        </View>
      </View>
      {!isWide && isMenuOpen ? (
        <Drawer
          placement="right"
          title={menuLabel}
          padding="sm"
          onClose={closeMenu}
        >
          <View
            {...childProps("drawerNav")}
            role="navigation"
            accessibilityLabel={menuLabel}
          >
            {items(closeMenu)}
          </View>
        </Drawer>
      ) : null}
    </View>
  );
};
