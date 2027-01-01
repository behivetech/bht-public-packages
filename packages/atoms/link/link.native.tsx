import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Linking,
  Text,
  type GestureResponderEvent,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from "react-native";
import { link } from "./link.block.native";
import type { LinkVariant } from "./link";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { LinkVariant } from "./link";

export interface LinkProps extends Omit<TextProps, "style" | "children"> {
  /** Where the link goes. An href with a URL scheme (`https:`, `http:`, `mailto:`, `tel:`), or any href of an `external` link, opens with `Linking.openURL` after `onPress`; for a relative or internal href, the app navigates in `onPress` (a native app has no page for a relative address to resolve against) */
  href: string;
  /** "inline" sits in running text and is always underlined; "standalone" stands on its own line (a "Back" or "Learn more" link); "bare" adds no look of its own; defaults to "inline" */
  variant?: LinkVariant;
  /** Lays the link out as an inline-block box instead of inline or inline-flex, so a margin on it holds; web only, native ignores it; defaults to false */
  inlineBlock?: boolean;
  /** Marks a link that leaves this app: pressing it opens `href` with `Linking.openURL`, and a mark shows after the text */
  external?: boolean;
  /** Text for assistive technology that says an external link opens elsewhere, for example "(opens in a new tab)"; read after the link text, as the accessibility hint */
  externalLabel?: string;
  /** Called when the link is pressed, before a link with a URL scheme opens. Navigate an internal link here; nothing else happens for it */
  onPress?: (event: GestureResponderEvent) => void;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<TextStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof link>;
  /** The link text */
  children?: ReactNode;
}

/** The mark an external link ends with: a symbol, hidden from assistive technology (the hint says it). */
const EXTERNAL_GLYPH = " ↗";

/** An href that starts with a URL scheme (`https:`, `http:`, `mailto:`, `tel:`): the platform opens it. */
const URL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * The React Native renderer of Link: a `Text` with the link role, so it also sits inside other text. An external
 * link, or one whose `href` has a URL scheme, opens through React Native's `Linking`; a relative one only calls `onPress`, because there is no
 * router here (the web's `linkComponent` has no native counterpart). A `Linking` failure, such as no app that
 * handles the address, is ignored: the press already reported through `onPress`.
 */
export const Link = ({
  href,
  variant = "inline",
  external = false,
  inlineBlock = false,
  externalLabel,
  onPress,
  style,
  styles,
  children,
  ...rest
}: LinkProps) => {
  const [rootProps, childProps] = useBlock(
    link,
    { [variant]: true, external, inlineBlock },
    { style, styles },
  );
  // An external link, or any href with a URL scheme (https:, mailto:, tel:), leaves the app through `Linking`.
  const opens = external || URL_SCHEME.test(href);
  const press = (event: GestureResponderEvent) => {
    onPress?.(event);
    if (opens) {
      Linking.openURL(href).catch(() => undefined);
    }
  };

  return (
    <Text
      // The mark after an external link's text is hidden, so a text label keeps it out of the name; the caller's wins.
      accessibilityLabel={
        external &&
        (typeof children === "string" || typeof children === "number")
          ? String(children)
          : undefined
      }
      accessibilityHint={external ? externalLabel : undefined}
      {...rest}
      {...(rootProps as TextProps)}
      onPress={press}
    >
      {children}
      {external && (
        <Text
          {...childProps("external")}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {EXTERNAL_GLYPH}
        </Text>
      )}
    </Text>
  );
};
