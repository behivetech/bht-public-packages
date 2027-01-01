import {
  useId,
  type HTMLAttributes,
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
} from "react";

import "./card.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { card } from "./card.block.web";

export type CardPadding = "none" | "sm" | "md" | "lg";
export type CardHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface CardProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "onSelect"
> {
  /** Controls internal padding; defaults to none so consumers opt in. Applies to the body when a header is present. */
  padding?: CardPadding;
  /** Optional icon rendered before the title in the header */
  icon?: ReactNode;
  /** Optional header title; omit along with `icon`/`action` to render no header */
  title?: ReactNode;
  /**
   * Which heading tag (`h1`–`h6`) wraps `title`, so the card's title takes its
   * correct place in the page's heading outline. Defaults to `3`, matching a
   * card nested one level below a page's `h1` title and a `section`'s `h2` —
   * override per-instance when a card sits at a different depth.
   */
  headingLevel?: CardHeadingLevel;
  /** Optional content rendered at the end of the header (buttons, menus, a close control, etc.) */
  action?: ReactNode;
  /**
   * Makes the body a real `<button>` — hover/focus affordance plus a centered,
   * stacked content layout — for tile/action-card patterns (a picker grid,
   * for example) instead of a static surface. A header with no `action` takes a
   * click too and passes it on to the body, so the whole card is the target; the
   * body stays the one button the keyboard and a screen reader reach. Distinct from `onClick` (a plain
   * pass-through to the root element, e.g. for stopping click propagation).
   * Omit for a plain, non-interactive card.
   */
  onSelect?: MouseEventHandler<HTMLButtonElement>;
  /**
   * For a toggle tile (a multi-select picker): sets `aria-pressed` on the body
   * button. Only meaningful together with `onSelect`; leave undefined for a
   * plain action card, which then has no `aria-pressed` at all.
   */
  pressed?: boolean;
  /**
   * Keeps the header fixed and scrolls only the body when content exceeds the
   * card's height. Only meaningful when the card has a bounded height (a
   * modal or drawer panel, for example).
   */
  scrollableBody?: boolean;
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Card body content */
  children?: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof card>;
}

/**
 * Passes a click on the header on to the body button, the header's next sibling. Found through the DOM, not a
 * ref: a hook other than `useId` would keep `Card` out of React Server Components, where a plain card renders.
 */
const clickBodyAfter = (event: MouseEvent<HTMLDivElement>) => {
  const body = event.currentTarget.nextElementSibling;

  if (body instanceof HTMLButtonElement) {
    body.click();
  }
};

const PADDING_KEYS = {
  none: "paddingNone",
  sm: "paddingSm",
  md: "paddingMd",
  lg: "paddingLg",
} as const;

export const Card = ({
  padding = "none",
  icon,
  title,
  headingLevel = 3,
  action,
  onSelect,
  pressed,
  scrollableBody = false,
  className,
  children,
  styles,
  ...rest
}: CardProps) => {
  const generatedTitleId = useId();
  const hasHeader =
    icon !== undefined || title !== undefined || action !== undefined;
  const hasTitle = title !== undefined;
  const interactive = onSelect !== undefined;
  // A header with no control of its own passes a click on to the body button, as on native: the whole card is the target.
  const headerPressable = interactive && hasHeader && action === undefined;
  const HeadingTag = `h${headingLevel}` as React.ElementType;
  // A section with no accessible name is not a meaningful landmark, so only
  // use <section> when there's an actual heading (title) to name it with.
  const RootTag = (hasTitle ? "section" : "div") as React.ElementType;
  const titleId = hasTitle ? `${generatedTitleId}-title` : undefined;

  const [rootProps, childProps] = useBlock(
    card,
    {
      [PADDING_KEYS[padding]]: true,
      interactive,
      toggledOn: interactive && pressed === true,
      headerPressable,
      scrollableBody,
    },
    { className, styles },
  );

  const BodyTag = (interactive ? "button" : "div") as React.ElementType;

  return (
    <RootTag {...rest} {...rootProps} aria-labelledby={titleId}>
      {hasHeader && (
        // a pointer convenience only: the body button is the keyboard and screen reader target, so the header adds no role or tab stop
        <div
          {...childProps("header")}
          onClick={headerPressable ? clickBodyAfter : undefined}
        >
          <span {...childProps("heading")}>
            {icon !== undefined && <span {...childProps("icon")}>{icon}</span>}
            {hasTitle && (
              <HeadingTag id={titleId} {...childProps("title")}>
                {title}
              </HeadingTag>
            )}
          </span>
          {action !== undefined && (
            <span {...childProps("action")}>{action}</span>
          )}
        </div>
      )}
      <BodyTag
        type={interactive ? "button" : undefined}
        onClick={onSelect}
        aria-pressed={interactive ? pressed : undefined}
        {...childProps("bodyPadding")}
      >
        {children}
      </BodyTag>
    </RootTag>
  );
};
