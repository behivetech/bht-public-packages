import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { ImageIcon } from "@behivetech/icons.image";
import {
  cloneElement,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  StyleSheet,
  View,
  type ImageStyle,
  type StyleProp,
} from "react-native";
import { imageCardMedia } from "./image-card-media.block.native";

/** The media box ratios the design allows, written as CSS ratios. */
export type ImageCardAspectRatio = "4/5" | "1/1" | "3/2";

export interface ImageCardMediaProps {
  /** The image, or any node that holds one; see `ImageCardProps.media` */
  media: ReactNode;
  /** Label for the failed-image fallback, read before the image's alt text */
  unavailableLabel: string;
  /** Aspect ratio of the box, held before the image loads */
  aspectRatio: ImageCardAspectRatio;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof imageCardMedia>;
}

/** What the media element may carry that the box reads or sets. */
interface MediaElementProps {
  source?: number | string | { uri?: string } | unknown[];
  src?: string;
  alt?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ImageStyle>;
  onError?: (event: unknown) => void;
}

/** Variant per ratio; a lookup, so a new ratio is one key here and one variant in the block. */
const ASPECT_VARIANTS = {
  "4/5": "aspect_4_5",
  "1/1": "aspect_1_1",
  "3/2": "aspect_3_2",
} as const;

/**
 * Names the image inside `media` so a changed image clears an earlier failure: the address of its `source` (a string,
 * or the `uri` of an object), or the asset number a `require` gives. A source it cannot name (a list of sources) keeps a failure until the card is
 * given a new `key`.
 */
const getMediaKey = (media: ReactElement<MediaElementProps>): string => {
  const { source, src } = media.props;
  let key = src ?? "";

  if (typeof source === "number") {
    key = String(source);
  } else if (typeof source === "string") {
    key = source;
  } else if (source !== undefined && !Array.isArray(source)) {
    key = source.uri ?? key;
  }

  return key;
};

/**
 * The card's media box: holds its aspect ratio before the image paints, sizes the image to fill the box and
 * swaps an image that failed to load (its `onError`) for an image icon at the same ratio.
 */
export const ImageCardMedia = ({
  media,
  unavailableLabel,
  aspectRatio,
  styles,
}: ImageCardMediaProps) => {
  const [failedKey, setFailedKey] = useState<string>();
  const [rootProps, childProps] = useBlock(
    imageCardMedia,
    { [ASPECT_VARIANTS[aspectRatio]]: true },
    { styles },
  );
  const element = isValidElement<MediaElementProps>(media) ? media : undefined;
  const key = element ? getMediaKey(element) : undefined;
  const hasFailed = key !== undefined && failedKey === key;
  const alt = element?.props.alt ?? element?.props.accessibilityLabel;
  let content = media;

  if (element && key !== undefined) {
    content = cloneElement(element, {
      style: StyleSheet.flatten([
        childProps("image").style,
        element.props.style,
      ]),
      onError: (event: unknown) => {
        setFailedKey(key);
        element.props.onError?.(event);
      },
    });
  }

  return (
    <View {...rootProps}>
      {hasFailed ? (
        <View
          {...childProps("fallback")}
          accessible
          role="img"
          accessibilityLabel={
            alt ? `${unavailableLabel}: ${alt}` : unavailableLabel
          }
        >
          <ImageIcon size="xl" />
        </View>
      ) : (
        content
      )}
    </View>
  );
};
