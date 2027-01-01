import { type HTMLAttributes, type ReactNode, useState } from "react";

import "./avatar.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { avatar } from "./avatar.block.web";
import { getInitials } from "./get-initials";

export type AvatarSize = "sm" | "md" | "lg";
export type AvatarShape = "circle" | "square";

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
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

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof avatar>;
}

export { getInitials };

/**
 * A picture, or the initials of a name, or a fallback, in a small circle or
 * square. A picture that fails to load falls back to the initials, so a broken
 * link never shows a broken image.
 */
export const Avatar = ({
  className,
  src,
  name,
  alt,
  fallback,
  size = "md",
  shape = "circle",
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
    { className, styles },
  );
  const accessibleProps =
    alt === undefined
      ? { "aria-hidden": true }
      : { role: "img", "aria-label": alt };

  return (
    <span {...rest} {...accessibleProps} {...rootProps}>
      {showImage ? (
        <img
          {...childProps("image")}
          src={src}
          alt=""
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span {...childProps("content")}>
          {initials === "" ? fallback : initials}
        </span>
      )}
    </span>
  );
};
