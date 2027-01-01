import { type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";

import {
  Card,
  type CardPadding,
  type CardHeadingLevel,
} from "@behivetech/atoms.card";
import { Button } from "@behivetech/atoms.button";
import { useReturnFocus } from "@behivetech/hooks.use-return-focus";
// The glyph, not the set: `<Icon name>` is a runtime lookup, so importing it
// here would pull all 22 icons into every consumer of Drawer.
import { CloseIcon } from "@behivetech/icons.close";
// Card is a separate package with its own CSS: pulling its block stylesheet in here (the real file, by
// package path, bundled by the tsup config) makes Drawer's own `dist/index.css` self-sufficient, so installing
// this package alone renders the panel styled, with no second stylesheet import.
import "@behivetech/atoms.card/card.block.css";
import "./drawer.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { drawer } from "./drawer.block.web";

export type DrawerPlacement = "top" | "right" | "bottom" | "left";

export interface DrawerProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Called when the drawer is dismissed (backdrop click, Escape, or the close button) */
  onClose: () => void;
  /** Optional header title; omit to render no header and no close button */
  title?: string;
  /** Accessible name of the close button, for translation; defaults to "Close" */
  closeLabel?: string;
  /** Accessible name of a drawer that has no `title`, for translation; defaults to "Dialog" */
  dialogLabel?: string;
  /**
   * Called when the drawer has closed, before focus goes back to the control that
   * opened it (which happens only when focus was lost on close); call
   * `event.preventDefault()` to move focus elsewhere yourself.
   */
  onCloseAutoFocus?: (event: Event) => void;
  /** Optional icon rendered before the title in the header; ignored if `title` is omitted */
  icon?: ReactNode;
  /** Internal padding of the panel body — same values as `Card`'s `padding` prop. The header's title starts where the padded content does */
  padding?: CardPadding;
  /** Which heading tag wraps `title` — same values as `Card`'s `headingLevel` prop */
  headingLevel?: CardHeadingLevel;
  /** Which edge the panel slides in from */
  placement: DrawerPlacement;
  /**
   * Whether a dimmed backdrop covers the rest of the page, blocks interaction with
   * it, and closes the drawer when clicked — a real modal. Defaults to true. Set
   * false for a non-blocking panel that floats alongside content the user can keep
   * interacting with, e.g. an always-visible properties panel that updates as a
   * different item is selected behind it.
   */
  backdrop?: boolean;
  /** Panel content */
  children: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof drawer>;
}

/** Whether `element` is drawn: `checkVisibility` where the browser has it, else no `display: none` or `visibility: hidden` up to `container`. */
const isVisible = (element: HTMLElement, container: HTMLElement) => {
  let visible = true;
  if (typeof element.checkVisibility === "function") {
    visible = element.checkVisibility({ checkVisibilityCSS: true });
  } else {
    for (
      let node: HTMLElement | null = element;
      node && node !== container && visible;
      node = node.parentElement
    ) {
      const style = getComputedStyle(node);
      visible = style.display !== "none" && style.visibility !== "hidden";
    }
  }
  return visible;
};

/**
 * Whether the keyboard reaches `element`, by the rules Radix's own trap uses:
 * in the tab order (`tabIndex >= 0`, which covers links, controls, iframes and
 * editable regions), not disabled, not a hidden input, and drawn.
 */
const isTabbable = (element: HTMLElement, container: HTMLElement) =>
  element.tabIndex >= 0 &&
  !element.matches(':disabled, input[type="hidden"]') &&
  !element.closest("[hidden], [inert]") &&
  isVisible(element, container);

/**
 * Keeps Option+Tab (Alt+Tab) inside the open drawer, wrapping from the last
 * tabbable element to the first and back, the way Radix's focus trap already
 * wraps a plain Tab. Radix leaves any Tab with a modifier to the browser, and
 * Safari moves through links on Option+Tab, so without this the drawer's last
 * link let focus out of a modal panel. Ctrl and Cmd stay the browser's.
 */
const wrapOptionTab = (event: KeyboardEvent<HTMLDivElement>) => {
  const container = event.currentTarget;
  const isOptionTab =
    event.key === "Tab" && event.altKey && !event.ctrlKey && !event.metaKey;
  const tabbables = isOptionTab
    ? Array.from(container.querySelectorAll<HTMLElement>("*")).filter(
        (element) => isTabbable(element, container),
      )
    : [];
  const first = tabbables[0];
  const last = tabbables[tabbables.length - 1];
  const active = container.ownerDocument.activeElement;
  const target = event.shiftKey ? last : first;
  const isAtEdge = event.shiftKey ? active === first : active === last;

  // Nothing to move to: keep focus where it is, as Radix does for a plain Tab.
  if (isOptionTab && !target) {
    event.preventDefault();
  }
  if (target && isAtEdge) {
    event.preventDefault();
    target.focus();
  }
};

const PLACEMENT_KEYS = {
  top: "placementTop",
  right: "placementRight",
  bottom: "placementBottom",
  left: "placementLeft",
} as const;

/**
 * A `Card` docked to one edge of the viewport as a slide-in panel, built on
 * Radix's `Dialog` for focus trapping, Escape-to-close, and outside-click-to-close.
 * `placement` controls which edge it docks to; `backdrop` controls whether it
 * blocks the rest of the page or floats alongside content the user can keep
 * interacting with. For a centered dialog that always blocks the page, use `Modal`.
 */
export const Drawer = ({
  className,
  onClose,
  title,
  closeLabel = "Close",
  dialogLabel = "Dialog",
  icon,
  padding,
  headingLevel,
  placement,
  backdrop = true,
  children,
  styles,
  onKeyDown,
  onCloseAutoFocus,
  ...rest
}: DrawerProps) => {
  const [rootProps, childProps] = useBlock(
    drawer,
    { [PLACEMENT_KEYS[placement]]: true },
    { className, styles },
  );

  const hasHeader = title !== undefined;

  const returnFocus = useReturnFocus(onCloseAutoFocus, {
    // Without a backdrop the drawer stays open when the page is pressed: a press there means the user moved on.
    outsidePressMovesOn: !backdrop,
  });

  const cardTitle = hasHeader ? (
    <RadixDialog.Title asChild>
      <span>{title}</span>
    </RadixDialog.Title>
  ) : undefined;

  const cardAction = hasHeader ? (
    <RadixDialog.Close asChild>
      <Button variant="ghost" size="sm" iconOnly aria-label={closeLabel}>
        <CloseIcon size="sm" />
      </Button>
    </RadixDialog.Close>
  ) : undefined;

  return (
    <RadixDialog.Root
      open
      modal={backdrop}
      onOpenChange={(open) => !open && onClose()}
    >
      <RadixDialog.Portal>
        {backdrop && <RadixDialog.Overlay {...childProps("backdrop")} />}
        <RadixDialog.Content
          {...rest}
          {...rootProps}
          onCloseAutoFocus={returnFocus}
          onPointerDownOutside={(e) => {
            if (!backdrop) e.preventDefault();
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (backdrop && !event.defaultPrevented) {
              wrapOptionTab(event);
            }
          }}
        >
          <Card
            {...childProps("panel")}
            icon={hasHeader ? icon : undefined}
            title={cardTitle}
            headingLevel={headingLevel}
            action={cardAction}
            padding={padding}
            scrollableBody
          >
            {!hasHeader && (
              <RadixDialog.Title {...childProps("visuallyHiddenTitle")}>
                {dialogLabel}
              </RadixDialog.Title>
            )}
            {children}
          </Card>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
};
