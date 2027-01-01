import { Card } from "@behivetech/atoms.card";
import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { imageCard } from "./image-card.block.native";
import {
  ImageCardMedia,
  type ImageCardAspectRatio,
} from "./image-card-media.native";

export type { ImageCardAspectRatio };

export interface ImageCardProps extends Omit<ViewProps, "style"> {
  /**
   * The image element: React Native's `Image` (or `expo-image`'s), with its `source` and its descriptive
   * `alt`. The card sizes it to fill the media box. If it calls `onError`, the box swaps it for an image icon
   * at the same aspect ratio, labeled with `unavailableLabel` and the alt text; a new `source` clears the
   * failure.
   */
  media: ReactNode;
  /** Card title, clamped at two lines. It names the card when it is pressable. Drawn inside a `Text`, so pass text or inline nodes. */
  title: ReactNode;
  /** Optional line under the title, clamped at one line. Drawn inside a `Text`, like the title. */
  subtitle?: ReactNode;
  /**
   * Optional row on the card's bottom edge (a price, a status badge); keep it non-interactive. Text you pass
   * straight in (a string or a number, alone or in a list or a fragment) is drawn in a `Text` with the card's
   * text color and the body type; a `Text` of your own cannot inherit them, because React Native has no inheritance
   */
  meta?: ReactNode;
  /**
   * Makes the whole card one link, named by the title: pressing it calls `onPress`, then opens the address
   * through React Native's `Linking` when it has a URL scheme (`https:`, `mailto:`, `tel:`). A relative address
   * only calls `onPress`, because there is no router to resolve it; navigate in your handler. Omit for a static
   * card with no press.
   */
  href?: string;
  /** Called when the card is pressed. Makes the card pressable on its own, or runs before `href` opens. */
  onPress?: () => void;
  /** Label for the failed-image fallback, read before the image's alt text. Defaults to "Image unavailable"; pass your translation. */
  unavailableLabel?: string;
  /** Aspect ratio of the media box, held before the image loads. Defaults to `4/5`. */
  aspectRatio?: ImageCardAspectRatio;
  /** The pressable card's accessible name; defaults to a `title` that is a string */
  accessibilityLabel?: string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof imageCard>;
}

const DEFAULT_UNAVAILABLE_LABEL = "Image unavailable";
const TITLE_LINES = 2;
const URL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * The React Native renderer of ImageCard: the same block as the web one, built on the native `Card` with no
 * padding. It takes the web's props except `headingLevel` (React Native has one heading role, so the title is
 * a `heading`) and `linkComponent` (there is no router to hand a link to); `onPress` is its own, beside `href`.
 */
export const ImageCard = ({
  media,
  title,
  subtitle,
  meta,
  href,
  onPress,
  unavailableLabel = DEFAULT_UNAVAILABLE_LABEL,
  aspectRatio = "4/5",
  accessibilityLabel,
  style,
  styles,
  ...rest
}: ImageCardProps) => {
  const isLinked = href !== undefined;
  const isPressable = isLinked || onPress !== undefined;
  const [rootProps, childProps] = useBlock(
    imageCard,
    { linked: isLinked },
    { style, styles },
  );
  const MetaWrapper = holdsText(meta) ? Text : View;
  // `Card` reads a flat style, so it gets the block's own, flattened
  const cardProps = {
    ...rootProps,
    style: StyleSheet.flatten(rootProps.style),
  };
  const Content = isPressable ? Pressable : View;
  const pressProps = isPressable
    ? {
        role: isLinked ? ("link" as const) : ("button" as const),
        accessibilityLabel:
          accessibilityLabel ?? (typeof title === "string" ? title : undefined),
        onPress: () => {
          onPress?.();
          if (href !== undefined && URL_SCHEME.test(href)) {
            // a refused address (no app to open it) is not an error of the card's
            Linking.openURL(href).catch(() => undefined);
          }
        },
      }
    : {};

  return (
    <Card {...rest} {...cardProps} padding="none">
      <Content {...childProps("content")} {...pressProps}>
        <ImageCardMedia
          media={media}
          unavailableLabel={unavailableLabel}
          aspectRatio={aspectRatio}
        />
        <View {...childProps("body")}>
          <Text
            {...childProps("title")}
            role="heading"
            numberOfLines={TITLE_LINES}
          >
            {title}
          </Text>
          {subtitle !== undefined && (
            <Text {...childProps("subtitle")} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
          {meta !== undefined && (
            <MetaWrapper {...childProps("meta")}>{meta}</MetaWrapper>
          )}
        </View>
      </Content>
    </Card>
  );
};
