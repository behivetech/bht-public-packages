import { NavItem } from "@behivetech/atoms.nav-item";
import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { siteFooter } from "./site-footer.block.native";
import type { SiteFooterGroup, SiteFooterLink } from "./site-footer-types";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type {
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterLinkProps,
} from "./site-footer-types";

export interface SiteFooterProps extends Omit<ViewProps, "style"> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** Brand mark, such as a wordmark or logo, shown in the lead column; a string is drawn in a `Text` */
  brand?: ReactNode;
  /** Link groups. Groups without links, and an empty list, render no heading */
  groups?: SiteFooterGroup[];
  /** Legal line shown in its own row under the groups, such as a copyright; a string is drawn in a `Text` */
  legal?: ReactNode;
  /** Called when a link is pressed. A native app has no router, so navigate to the link's `href` here (or open it with `Linking`) */
  onLinkPress?: (link: SiteFooterLink) => void;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof siteFooter>;
  /** Free content rendered under the brand, such as contact details; a string is drawn in a `Text` */
  children?: ReactNode;
}

/**
 * The React Native renderer of SiteFooter: the same block as the web one. Groups stack on a phone and sit in
 * columns from the `md` width (768 dp), and the links of a group wrap in a row, each in a 44 dp-tall target.
 * A link is a `NavItem` with no `href`: pressing it calls `onLinkPress`. There is no `linkComponent`.
 *
 * Safe area: the footer is the last thing on the screen, so over the home indicator pass the bottom inset of
 * your safe-area library as padding in `style`; the package depends on none.
 */
export const SiteFooter = ({
  brand,
  groups = [],
  legal,
  onLinkPress,
  style,
  styles,
  children,
  ...rest
}: SiteFooterProps) => {
  const [rootProps, childProps] = useBlock(siteFooter, {}, { style, styles });
  const visibleGroups = groups.filter((group) => group.links.length > 0);
  const hasLead = Boolean(brand) || Boolean(children);
  const BrandWrapper = holdsText(brand) ? Text : View;
  const ContentWrapper = holdsText(children) ? Text : View;
  const LegalWrapper = holdsText(legal) ? Text : View;

  return (
    <View role="contentinfo" {...rest} {...rootProps}>
      <View {...childProps("body")}>
        {hasLead ? (
          <View {...childProps("lead")}>
            {brand ? (
              <BrandWrapper {...childProps("brand")}>{brand}</BrandWrapper>
            ) : null}
            {children ? (
              <ContentWrapper {...childProps("content")}>
                {children}
              </ContentWrapper>
            ) : null}
          </View>
        ) : null}
        {visibleGroups.map((group, index) => (
          <View key={`${index}-${group.title}`} {...childProps("group")}>
            <Text {...childProps("heading")} role="heading">
              {group.title}
            </Text>
            <View {...childProps("links")} role="list">
              {group.links.map((link) => (
                <View
                  key={`${link.href}:${link.label}`}
                  {...childProps("item")}
                  role="listitem"
                >
                  <NavItem color="primary" onPress={() => onLinkPress?.(link)}>
                    {link.label}
                  </NavItem>
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
      {legal ? (
        <LegalWrapper {...childProps("legal")}>{legal}</LegalWrapper>
      ) : null}
    </View>
  );
};
