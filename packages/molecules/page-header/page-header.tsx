import { type HTMLAttributes, type ReactNode } from "react";

import "./page-header.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { pageHeader } from "./page-header.block.web";

export type PageHeaderHeadingLevel = 1 | 2 | 3;

export interface PageHeaderProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "title"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** The page title */
  title: string;
  /** Which heading tag wraps the title; defaults to 1, the page's one `h1` */
  headingLevel?: PageHeaderHeadingLevel;
  /** Optional line under the title that says what the page is for */
  description?: ReactNode;
  /** Optional link above the title that goes up one level, usually a `Link` with an arrow icon */
  back?: ReactNode;
  /** Optional actions at the end of the title row, usually a `Button`; on a phone they wrap under the title */
  actions?: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof pageHeader>;
}

/**
 * The top of a page inside an app shell: an optional back link, the title as the
 * page's heading, an optional description, and the page's actions. It owns the
 * layout only, so every page in every app lines up the same way.
 */
export const PageHeader = ({
  className,
  title,
  headingLevel = 1,
  description,
  back,
  actions,
  styles,
  ...rest
}: PageHeaderProps) => {
  const [rootProps, childProps] = useBlock(
    pageHeader,
    {},
    { className, styles },
  );
  const Heading = `h${headingLevel}` as const;

  return (
    <header {...rest} {...rootProps}>
      {back !== undefined && <div {...childProps("back")}>{back}</div>}
      <div {...childProps("row")}>
        <div {...childProps("text")}>
          <Heading {...childProps("title")}>{title}</Heading>
          {description !== undefined && (
            <p {...childProps("description")}>{description}</p>
          )}
        </div>
        {actions !== undefined && (
          <div {...childProps("actions")}>{actions}</div>
        )}
      </div>
    </header>
  );
};
