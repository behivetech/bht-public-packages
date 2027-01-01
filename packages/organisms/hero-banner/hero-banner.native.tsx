import { Link } from "@behivetech/atoms.link";
import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Image,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { heroBanner } from "./hero-banner.block.native";
import type { HeroBannerCta } from "./hero-banner";

// The type the web renderer owns, re-exported so the native entry declares the same name. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { HeroBannerCta } from "./hero-banner";

export interface HeroBannerProps extends Omit<ViewProps, "style" | "children"> {
  /** Main heading text */
  headline?: string;
  /** Supporting text shown below the headline */
  subtext?: string;
  /** Background image URL rendered behind the content; the image is loaded from the URL as given */
  imageUrl?: string;
  /**
   * Background image URL used instead of `imageUrl` on phones (a window narrower than 640 dp), for artwork
   * composed for a tall, narrow frame; without it phones show `imageUrl`
   */
  imageUrlPhone?: string;
  /** Call-to-action links; an entry without both a label and an href is skipped */
  ctaButtons?: HeroBannerCta[];
  /** Horizontal alignment of the content; defaults to center */
  align?: "left" | "center" | "right";
  /**
   * Where the content sits vertically on phones: `center` (default) or `bottom`, which leaves
   * the artwork above the text clear. Wider screens always center it.
   */
  phoneContentAlign?: "center" | "bottom";
  /** Called when a call-to-action is pressed, before an `href` with a URL scheme opens. A native app has no router, so navigate to a relative `href` here */
  onCtaPress?: (cta: HeroBannerCta) => void;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof heroBanner>;
  /** Additional content rendered after the CTA; a string is drawn as supporting text */
  children?: ReactNode;
}

const ALIGN_KEYS = {
  left: "alignLeft",
  center: "alignCenter",
  right: "alignRight",
} as const;

/** The width in dp below which `imageUrlPhone` is shown: `maxSm`, the web's `max-width: 40rem` (16 dp to the rem). */
const PHONE_WIDTH = 640;

/**
 * The React Native renderer of HeroBanner: the same block as the web one, with the image drawn by an `Image`
 * that fills the banner under the scrim and the content (React Native's `ImageBackground` is deprecated). The
 * image is the URL given, loaded as it is: the web hands it to CSS as a custom property (`vars`), which native
 * has no use for, and a phone-width window picks `imageUrlPhone` in place of the media query. The scrim over
 * the image is a view of its own at the web's default darkness (the `--hero-banner-scrim-opacity` hook has no
 * native counterpart: restyle the `scrim` child through `styles`). Without an image the banner shows its
 * surface color. A call-to-action is a `Link` that opens an `href` with a URL scheme and calls `onCtaPress`.
 *
 * Safe area: the banner is as tall as its content, so it takes no inset itself. Under a transparent status bar,
 * pass the top inset of your safe-area library as padding in `style`; the package depends on none.
 */
export const HeroBanner = ({
  headline,
  subtext,
  imageUrl,
  imageUrlPhone,
  ctaButtons,
  align = "center",
  phoneContentAlign = "center",
  onCtaPress,
  style,
  styles,
  children,
  ...rest
}: HeroBannerProps) => {
  const [rootProps, childProps] = useBlock(
    heroBanner,
    {
      [ALIGN_KEYS[align]]: true,
      phoneBottom: phoneContentAlign === "bottom",
    },
    { style, styles },
  );
  const { width } = useWindowDimensions();
  const uri = width < PHONE_WIDTH && imageUrlPhone ? imageUrlPhone : imageUrl;

  // `ctaButtons` can come from content an editor saved half-filled (a label typed before the URL was
  // pasted). Those entries are skipped rather than rendered as a dead link.
  const ctas: HeroBannerCta[] = (
    Array.isArray(ctaButtons) ? ctaButtons : []
  ).filter(
    (cta): cta is HeroBannerCta =>
      Boolean(cta) && Boolean(cta.label) && Boolean(cta.href),
  );

  const content = (
    <>
      <View {...childProps("scrim")} />
      <View {...childProps("content")}>
        {headline ? (
          <Text {...childProps("headline")} role="heading">
            {headline}
          </Text>
        ) : null}
        {subtext ? <Text {...childProps("subtext")}>{subtext}</Text> : null}
        {ctas.length > 0 ? (
          <View {...childProps("ctas")}>
            {ctas.map((cta, index) => (
              <Link
                key={`${cta.href}-${index}`}
                variant="bare"
                href={cta.href ?? ""}
                {...(cta.variant === "secondary"
                  ? childProps("ctaSecondary")
                  : childProps("cta"))}
                onPress={() => onCtaPress?.(cta)}
              >
                {cta.label}
              </Link>
            ))}
          </View>
        ) : null}
        {holdsText(children) ? (
          <Text {...childProps("subtext")}>{children}</Text>
        ) : (
          children
        )}
      </View>
    </>
  );

  return (
    <View {...rest} {...rootProps}>
      {uri ? (
        <Image
          {...childProps("image")}
          source={{ uri }}
          resizeMode="cover"
          // decoration: the headline says what the banner is about
          accessible={false}
        />
      ) : null}
      {content}
    </View>
  );
};
