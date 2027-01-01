import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";

import { Spinner } from "@behivetech/atoms.spinner";
import "./page-state.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { pageState } from "./page-state.block.web";

export type PageStateVariant =
  "loading" | "error" | "no-access" | "not-found" | "empty";

export type PageStateHeadingLevel = 1 | 2 | 3;

export interface PageStateProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Which page state this is: "loading" (a spinner and text, for a page whose shape is not known yet), "error", "no-access", "not-found" or "empty" */
  variant: PageStateVariant;
  /** Headline that says what happened; for "loading" it is the text announced and shown beside the spinner */
  title: string;
  /** Optional sentence that says why and what the reader can do */
  description?: ReactNode;
  /** Icon in the tinted disc above the title, for every variant but "loading"; decorative */
  icon?: ReactNode;
  /** A support reference the reader can quote, for example "Reference: 7f3a9c"; shown under the description, for "error" */
  reference?: ReactNode;
  /** Actions under the text, usually a `Button` and a `Link`; for "error" a retry, for "empty" the add action */
  actions?: ReactNode;
  /** Which heading tag wraps the title; defaults to 2, because the page's `h1` is usually the `PageHeader` above. Use 1 where this state replaces the whole page */
  headingLevel?: PageStateHeadingLevel;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof pageState>;
}

const VARIANT_KEYS = {
  loading: "variantLoading",
  error: "variantError",
  "no-access": "variantNoAccess",
  "not-found": "variantNotFound",
  empty: "variantEmpty",
} as const;

/**
 * What a page shows instead of its content: loading, an error, no access,
 * not found, or nothing yet. Centered like `EmptyState`, with a title, a tinted
 * icon, an optional support reference and the actions that get the reader
 * out. The "error" variant moves focus to its title when it appears, so a
 * keyboard or screen reader user lands on what went wrong; "loading" is a
 * polite status. For a page whose shape is known, prefer `Skeleton`.
 */
export const PageState = ({
  className,
  variant,
  title,
  description,
  icon,
  reference,
  actions,
  headingLevel = 2,
  styles,
  ...rest
}: PageStateProps) => {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [rootProps, childProps] = useBlock(
    pageState,
    { [VARIANT_KEYS[variant]]: true },
    { className, styles },
  );
  const Heading = `h${headingLevel}` as const;
  const isLoading = variant === "loading";
  const movesFocus = variant === "error";

  useEffect(() => {
    if (movesFocus) {
      titleRef.current?.focus();
    }
  }, [movesFocus]);

  return (
    <div {...rest} {...rootProps}>
      {isLoading ? (
        <div {...childProps("loading")}>
          <Spinner label={title} size="lg" />
          <p {...childProps("loadingText")} aria-hidden="true">
            {title}
          </p>
        </div>
      ) : (
        <>
          {icon !== undefined && (
            <div {...childProps("icon")} aria-hidden="true">
              {icon}
            </div>
          )}
          <Heading
            ref={titleRef}
            {...childProps("title")}
            tabIndex={movesFocus ? -1 : undefined}
          >
            {title}
          </Heading>
          {description !== undefined && (
            <p {...childProps("description")}>{description}</p>
          )}
          {reference !== undefined && (
            <p {...childProps("reference")}>{reference}</p>
          )}
        </>
      )}
      {actions !== undefined && !isLoading && (
        <div {...childProps("actions")}>{actions}</div>
      )}
    </div>
  );
};
