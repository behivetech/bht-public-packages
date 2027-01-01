import { type HTMLAttributes, type ReactNode } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import {
  Card,
  type CardPadding,
  type CardHeadingLevel,
} from "@behivetech/atoms.card";
import { Button } from "@behivetech/atoms.button";
// The glyph, not the set: `<Icon name>` is a runtime lookup, so importing it
// here would pull all 22 icons into every consumer of Modal.
import { CloseIcon } from "@behivetech/icons.close";
// Card is a separate package with its own CSS: pulling its block stylesheet in here (the real file, by
// package path, bundled by the tsup config) makes Modal's own `dist/index.css` self-sufficient, so installing
// this package alone renders the panel styled, with no second stylesheet import.
import "@behivetech/atoms.card/card.block.css";
import "./modal.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { modal } from "./modal.block.web";
import { useReturnFocus } from "@behivetech/hooks.use-return-focus";

/** `default` is a centered Card panel; `fullscreen` fills the viewport. */
export type ModalSize = "default" | "fullscreen";

export interface ModalProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Called when the modal is dismissed (backdrop click, Escape, or the close button) */
  onClose: () => void;
  /** Optional header title; omit to render no header and no close button */
  title?: ReactNode;
  /**
   * `default` is a `Card` panel centered in the viewport. `fullscreen` fills the
   * viewport with no `Card` panel: a top bar holds the `title` and the close
   * button and `children` fill the rest, for content such as a lightbox.
   * Fullscreen ignores `icon`, `padding` and `headingLevel`, and its title is
   * not a heading. The close button is always there, with or without a title.
   */
  size?: ModalSize;
  /** Accessible name of the close button, for translation; defaults to "Close" */
  closeLabel?: string;
  /** Accessible name of a modal that has no `title`, for translation; defaults to "Dialog" */
  dialogLabel?: string;
  /**
   * Called when the modal has closed, before focus goes back to the control that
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
  /**
   * Action buttons kept below the content. They stay visible while the content
   * scrolls under the panel's height cap, so a long form never pushes Save off
   * the screen. Ignored by `size="fullscreen"`, which has no panel.
   */
  footer?: ReactNode;
  /** Dialog content */
  children: ReactNode;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof modal>;
}

/**
 * A `Card` centered in the viewport with a dimmed backdrop that blocks
 * interaction with the rest of the page, built on Radix's `Dialog` for focus
 * trapping, Escape-to-close, and outside-click-to-close. `size="fullscreen"`
 * drops the `Card` and fills the viewport instead. For a panel that docks
 * to an edge of the viewport instead, use `Drawer`.
 */
export const Modal = ({
  className,
  onClose,
  title,
  icon,
  padding,
  headingLevel,
  size = "default",
  closeLabel = "Close",
  dialogLabel = "Dialog",
  onCloseAutoFocus,
  footer,
  children,
  styles,
  ...rest
}: ModalProps) => {
  const isFullscreen = size === "fullscreen";
  const hasFooter = footer !== undefined && footer !== null && footer !== false;
  const [rootProps, childProps] = useBlock(
    modal,
    {
      fullscreen: isFullscreen,
      // The body padding moves from the Card to the content when a footer is shown.
      paddingNone: hasFooter && (padding ?? "none") === "none",
      paddingSm: hasFooter && padding === "sm",
      paddingMd: hasFooter && padding === "md",
      paddingLg: hasFooter && padding === "lg",
    },
    { className, styles },
  );
  const hasHeader = title !== undefined && title !== null && title !== false;
  const returnFocus = useReturnFocus(onCloseAutoFocus);

  const cardTitle = hasHeader ? (
    <RadixDialog.Title asChild>
      <span>{title}</span>
    </RadixDialog.Title>
  ) : undefined;

  const closeButton = (
    <RadixDialog.Close asChild>
      <Button
        variant="ghost"
        size={isFullscreen ? "lg" : "sm"}
        iconOnly
        aria-label={closeLabel}
      >
        <CloseIcon size={isFullscreen ? "md" : "sm"} />
      </Button>
    </RadixDialog.Close>
  );

  const cardAction = hasHeader ? closeButton : undefined;

  const hiddenTitle = !hasHeader && (
    <RadixDialog.Title {...childProps("visuallyHiddenTitle")}>
      {dialogLabel}
    </RadixDialog.Title>
  );

  // A fullscreen modal has no backdrop to tap, so Close is there with or without a title.
  const fullscreenContent = (
    <>
      <div {...childProps("topBar")}>
        {hasHeader ? (
          <RadixDialog.Title asChild>
            <span {...childProps("topBarTitle")}>{title}</span>
          </RadixDialog.Title>
        ) : (
          hiddenTitle
        )}
        {closeButton}
      </div>
      <div {...childProps("stage")}>{children}</div>
    </>
  );

  // With a footer the panel's body scrolls with no padding of its own: the content
  // carries the padding, and the footer sticks to the bottom edge of the scroll area.
  const content = hasFooter ? (
    <>
      <div {...childProps("content")}>{children}</div>
      <div {...childProps("footer")}>{footer}</div>
    </>
  ) : (
    children
  );

  const panel = (
    <Card
      {...childProps("panel")}
      icon={hasHeader ? icon : undefined}
      title={cardTitle}
      headingLevel={headingLevel}
      action={cardAction}
      padding={hasFooter ? "none" : padding}
      scrollableBody
    >
      {hiddenTitle}
      {content}
    </Card>
  );

  return (
    <RadixDialog.Root open modal onOpenChange={(open) => !open && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay {...childProps("backdrop")} />
        <RadixDialog.Content
          {...rest}
          {...rootProps}
          onCloseAutoFocus={returnFocus}
        >
          {isFullscreen ? fullscreenContent : panel}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
};
