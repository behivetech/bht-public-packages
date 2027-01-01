import { cloneElement, Fragment, isValidElement, type ReactNode } from "react";

/**
 * Puts the gallery's own class on the image an app's `renderImage` returned, merged with the image's own
 * `className`, so the image fits its tile or the lightbox without the app passing anything on. It exists because the
 * gallery styles only its own nodes: the class reaches the image as a prop, not through a selector. Text, a
 * fragment or nothing is returned as it is.
 *
 * @param drawn What `renderImage` returned.
 * @param classFor Gives the class to set, from the image's own `className`.
 * @returns The same element with the class set, or `drawn` untouched.
 */
export const fitImage = (
  drawn: ReactNode,
  classFor: (own: string | undefined) => string | undefined,
): ReactNode =>
  isValidElement<{ className?: string }>(drawn) && drawn.type !== Fragment
    ? cloneElement(drawn, { className: classFor(drawn.props.className) })
    : drawn;
