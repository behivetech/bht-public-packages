import { useEffect, type RefObject } from "react";

/**
 * A disabled button cannot keep focus, so when Previous or Next becomes disabled
 * while holding it (or focus fell to the page), hand it to the other arrow.
 * `rootRef` holds exactly those two buttons, in that order; Close sits outside it.
 */
export const useStrandedFocus = (
  rootRef: RefObject<HTMLElement | null>,
  canGoPrevious: boolean,
  canGoNext: boolean,
) => {
  useEffect(() => {
    const [previous, next] = Array.from(
      rootRef.current?.querySelectorAll("button") ?? [],
    );
    const active = document.activeElement;
    const focusLost = active === document.body || active === null;
    const target = canGoPrevious ? previous : next;
    const stranded =
      (!canGoPrevious && (active === previous || focusLost)) ||
      (!canGoNext && (active === next || focusLost));

    if (stranded && target && !target.disabled) {
      target.focus();
    }
  }, [rootRef, canGoPrevious, canGoNext]);
};
