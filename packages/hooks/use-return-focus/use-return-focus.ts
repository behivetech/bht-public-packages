import { useState } from "react";

/**
 * What a click can land on and focus: the control a dialog was opened from. Not an element with `tabindex="-1"`,
 * which is a container that takes focus only from a script (a dialog's own content, a skip link's `main`).
 */
const FOCUSABLE_SELECTOR =
  'a[href], area[href], button, input, select, textarea, summary, iframe, [tabindex]:not([tabindex="-1"]), [contenteditable]:not([contenteditable="false"])';

/** A dialog's own container, where Radix puts focus when the element inside it that had focus is removed. */
const DIALOG_CONTAINER_SELECTOR = '[role="dialog"], [role="alertdialog"]';

/**
 * What Radix portals a popup into (a DropdownMenu, a Popover, a Select) when it is opened from inside a dialog: the
 * popup sits in `document.body`, outside the dialog's element, but it belongs to the dialog the user is working in.
 * A popper-positioned popup has the wrapper; a Select's item-aligned list has only its role. Any such popup counts,
 * whichever dialog or page control opened it.
 */
const POPUP_SELECTOR =
  '[data-radix-popper-content-wrapper], [role="menu"], [role="listbox"]';

/**
 * How long after a pointer press its control still counts as the opener. A click opens a dialog within a few
 * hundred milliseconds; a dialog the page opens later, on a timer or a response, has no opener of its own.
 */
const POINTER_OPENER_WINDOW_MS = 1000;

interface PointerPress {
  /** What the pointer pressed. */
  target: Element | null;
  /** The focusable control around the target, if there is one. */
  control: HTMLElement | null;
  at: number;
  /** Whether the target sits inside a dialog, such as the one that is open, or in a popup opened from one. */
  insideDialog: boolean;
}

// Safari and Firefox on macOS, and every iPhone browser, do not focus a button on a click or a tap, so the control
// that opened a dialog is not `document.activeElement` there. The last control a pointer pressed stands in for it.
let lastPress: PointerPress | null = null;
// Counts every pointer press, so a dialog can tell whether the user pressed something after it opened.
let pressCount = 0;

const recordPress = (event: Event) => {
  const { target } = event;
  const element = target instanceof Element ? target : null;
  pressCount += 1;
  lastPress = {
    target: element,
    control: element?.closest<HTMLElement>(FOCUSABLE_SELECTOR) ?? null,
    at: Date.now(),
    insideDialog:
      element?.closest(`${DIALOG_CONTAINER_SELECTOR}, ${POPUP_SELECTOR}`) !=
      null,
  };
};

// A key press means the keyboard, which does move focus, is in use: `document.activeElement` is the opener then.
const forgetPress = () => {
  lastPress = null;
};

if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", recordPress, true);
  document.addEventListener("keydown", forgetPress, true);
}

/** The control that opened the dialog: the one a pointer just pressed, else the focused element, else none. */
const findOpener = (): HTMLElement | null => {
  let opener: HTMLElement | null = null;
  if (typeof document !== "undefined") {
    const pressedControl = lastPress?.control ?? null;
    const pressed =
      lastPress &&
      pressedControl?.isConnected &&
      Date.now() - lastPress.at <= POINTER_OPENER_WINDOW_MS
        ? pressedControl
        : null;
    const active = document.activeElement;
    const focused =
      active instanceof HTMLElement && active !== document.body ? active : null;
    opener = pressed ?? focused;
  }
  return opener;
};

/**
 * Whether focus was lost when the dialog closed: it sits on the page body (the focused element inside the dialog
 * was removed with it), or on the container of an enclosing dialog that holds the opener (Radix's fallback when
 * the element that had focus inside it went away). Focus anywhere else was put there by the page or the user.
 */
const isFocusLost = (opener: HTMLElement) => {
  const doc = opener.ownerDocument;
  const active = doc.activeElement;
  const onFallbackContainer =
    active instanceof HTMLElement &&
    active.matches(DIALOG_CONTAINER_SELECTOR) &&
    active.contains(opener);
  return (
    active === null ||
    active === doc.body ||
    active === doc.documentElement ||
    onFallbackContainer
  );
};

/**
 * Whether the user pressed another control on the page after the dialog opened, one still there (outside a drawer
 * with no backdrop, say). Safari and iPhones leave focus on the body after that press, which reads as lost focus,
 * but the user moved on, so focus is not pulled back to the opener.
 */
const choseAnotherControl = (opener: HTMLElement, pressesAtOpen: number) =>
  pressCount > pressesAtOpen &&
  lastPress?.control != null &&
  lastPress.control !== opener &&
  lastPress.control.isConnected;

/**
 * Whether the user's last press, after the dialog opened, landed anywhere outside every dialog and not on the
 * opener: page text or a canvas that no browser focuses, which leaves focus on the body like lost focus.
 */
const pressedOutsideDialog = (opener: HTMLElement, pressesAtOpen: number) =>
  pressCount > pressesAtOpen &&
  lastPress !== null &&
  !lastPress.insideDialog &&
  !(lastPress.target !== null && opener.contains(lastPress.target));

/** Options of {@link useReturnFocus}. */
export interface UseReturnFocusOptions {
  /**
   * Set it for a dialog with no backdrop, which stays open when the user presses the page behind it: a press
   * outside the dialog, on anything and not on the opener, then means the user moved on, and focus stays where
   * the page left it. Leave it off for a modal dialog, where a press on its overlay is how the user closes it
   * and focus goes back to the opener.
   * @default false
   */
  outsidePressMovesOn?: boolean;
}

/**
 * Returns focus to the control that opened a dialog its caller mounts, when the dialog closes and focus was lost.
 * Radix returns focus only to its own `Dialog.Trigger`, which such a dialog does not have, so without this focus
 * falls to the page body. Focus the page or the user moved somewhere else (a new row, an error notice, a field
 * outside a non-modal drawer) stays where it is. A caller's handler that calls `preventDefault()` decides instead.
 *
 * @param onCloseAutoFocus - the caller's own handler, called first
 * @param options - how the dialog tells the user moved on, see {@link UseReturnFocusOptions}
 * @returns the handler to pass to Radix's `Dialog.Content` as `onCloseAutoFocus`
 * @example
 * ```tsx
 * const returnFocus = useReturnFocus();
 * <Dialog.Content onCloseAutoFocus={returnFocus}>...</Dialog.Content>
 * ```
 */
export const useReturnFocus = (
  onCloseAutoFocus?: (event: Event) => void,
  options: UseReturnFocusOptions = {},
): ((event: Event) => void) => {
  const [opener] = useState(findOpener);
  const [pressesAtOpen] = useState(() => pressCount);
  const { outsidePressMovesOn = false } = options;
  return (event: Event) => {
    onCloseAutoFocus?.(event);
    if (!event.defaultPrevented) {
      // Always stop Radix's own fallback, which would focus the body or the opener whatever the page did.
      event.preventDefault();
      if (opener?.isConnected && isFocusLost(opener)) {
        const userMovedOn =
          choseAnotherControl(opener, pressesAtOpen) ||
          (outsidePressMovesOn && pressedOutsideDialog(opener, pressesAtOpen));
        if (!userMovedOn) {
          opener.focus();
        }
      }
    }
  };
};
