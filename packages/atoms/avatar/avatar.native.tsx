import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { type ReactNode, useState } from "react";
import {
  Image,
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { avatar } from "./avatar.block.native";
import { getInitials } from "./get-initials";
import type { AvatarShape, AvatarSize } from "./avatar";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { AvatarShape, AvatarSize } from "./avatar";
export { getInitials };

export interface AvatarProps extends Omit<ViewProps, "style" | "children"> {
  /** Picture to show; when it is missing or fails to load, the initials of `name` show instead */
  src?: string;
  /** The person's or organization's name; its first letters are the fallback content */
  name?: string;
  /**
   * Accessible name of the avatar, for example "Camp Greenwood". Without it the
   * avatar is decorative and hidden from assistive technology, which is right
   * when the name is written beside it.
   */
  alt?: string;
  /** Shown when there is neither a loadable `src` nor a `name`, for example an icon */
  fallback?: ReactNode;
  /** Controls the size; defaults to md */
  size?: AvatarSize;
  /** "circle" for people, "square" for organizations; defaults to circle */
  shape?: AvatarShape;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof avatar>;
}

/**
 * The React Native renderer of Avatar: the same block as the web one, with the same props. The initials, or a
 * `fallback` of any kind, sit in a `Text` (an icon element nests in it), so a string, a number or a
 * `FormattedMessage` cannot reach a bare `View`.
 */
export const Avatar = ({
  src,
  name,
  alt,
  fallback,
  size = "md",
  shape = "circle",
  style,
  styles,
  ...rest
}: AvatarProps) => {
  // The failed address, not a boolean, so a new `src` gets a fresh try.
  const [failedSrc, setFailedSrc] = useState<string>();
  const showImage = src !== undefined && src !== failedSrc;
  const initials = name === undefined ? "" : getInitials(name);
  const [rootProps, childProps] = useBlock(
    avatar,
    { [size]: true, [shape]: true },
    { style, styles },
  );
  // Named, it is an image; unnamed, it is decorative and left out of the accessibility tree.
  const accessibleProps =
    alt === undefined
      ? {
          accessibilityElementsHidden: true,
          importantForAccessibility: "no-hide-descendants" as const,
        }
      : { accessible: true, role: "img" as const, accessibilityLabel: alt };

  return (
    <View {...rest} {...accessibleProps} {...rootProps}>
      {showImage ? (
        <Image
          {...childProps("image")}
          source={{ uri: src }}
          resizeMode="cover"
          accessible={false}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <Text {...childProps("content")}>
          {initials === "" ? fallback : initials}
        </Text>
      )}
    </View>
  );
};
