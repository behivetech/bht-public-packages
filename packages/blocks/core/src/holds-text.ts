import { Fragment, isValidElement, type ReactNode } from "react";

/**
 * Whether content holds text of its own: a string or number, alone or in an array or a fragment. React Native
 * renders raw text only inside a `Text`, so a native renderer wraps content that holds text in one (a `Text`
 * may hold elements too) and gives content of elements only a `View`.
 *
 * @param content - Any renderable node.
 * @returns True when a string or number is reachable without entering another element.
 */
export const holdsText = (content: ReactNode): boolean => {
  let found = false;

  if (typeof content === "string" || typeof content === "number") {
    found = true;
  } else if (Array.isArray(content)) {
    found = content.some(holdsText);
  } else if (isValidElement<{ children?: ReactNode }>(content)) {
    found = content.type === Fragment && holdsText(content.props.children);
  }

  return found;
};
