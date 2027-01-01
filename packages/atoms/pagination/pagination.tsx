import { useRef, type HTMLAttributes } from "react";

import "./pagination.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { Button } from "@behivetech/atoms.button";
import { Select } from "@behivetech/atoms.select";
import { Spinner } from "@behivetech/atoms.spinner";
import { ArrowLeftIcon } from "@behivetech/icons.arrow-left";
import { ArrowRightIcon } from "@behivetech/icons.arrow-right";
import { pagination } from "./pagination.block.web";
import {
  DEFAULT_LABELS,
  DEFAULT_PAGE_SIZE_OPTIONS,
  readPagination,
  type PaginationLabels,
} from "./pagination-model";

export type { PaginationLabels } from "./pagination-model";

export interface PaginationProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onChange"
> {
  /** How many rows there are in all, over every page */
  total: number;
  /** The page shown, counting from 1. Controlled: update it when `action` is called, at once, before the rows arrive */
  page: number;
  /** How many rows a page holds */
  pageSize: number;
  /** The rows-per-page choices; defaults to 25, 50 and 100. A `pageSize` that is not among them is added */
  pageSizeOptions?: number[];
  /** Called with the new page and page size when a person steps to the previous or next page (page size unchanged) or chooses another rows-per-page (page 1) */
  action: (page: number, pageSize: number) => void;
  /** Shows a spinner beside the position while the page loads. The buttons stay usable and focus stays where it was */
  pending?: boolean;
  /** Makes the whole control inert */
  disabled?: boolean;
  /** The accessible name of the control, a navigation landmark; defaults to "Pagination" */
  label?: string;
  /** The texts, for translation; any left out keep their English default */
  labels?: Partial<PaginationLabels>;
  /** Forces the compact layout (the short "Rows" label, the position on the right); below the `sm` breakpoint it is on by itself */
  compact?: boolean;
  /** Additional class names to merge with the component root element */
  className?: string;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof pagination>;
}

/**
 * Pagination for a list or a table: the rows on show out of the total ("26–50 of 112"), a rows-per-page choice
 * and the previous and next page buttons, with no numbered pages and no jump-to-page field. It is controlled: it
 * holds no page of its own, so the caller updates `page` when `action` is called and may show a `pending` spinner
 * while the rows load. A screen reader hears "Rows 26 to 50 of 112" and the position is announced as it changes.
 * Whether to show the control at all is the screen's decision.
 */
export const Pagination = ({
  total,
  page,
  pageSize,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  action,
  pending = false,
  disabled = false,
  label = "Pagination",
  labels,
  compact = false,
  className,
  styles,
  ...rest
}: PaginationProps) => {
  const text = { ...DEFAULT_LABELS, ...labels };
  const view = readPagination(total, page, pageSize, pageSizeOptions);
  const current = Math.min(view.lastPage, Math.max(1, Math.floor(page)));
  const steps = useRef<HTMLDivElement>(null);
  const [rootProps, childProps] = useBlock(
    pagination,
    { compact },
    { className, styles },
  );

  // A step that reaches the first or last page disables its own button; focus moves to the other one first, so a
  // keyboard user is not dropped onto the page.
  const stepTo = (target: number, other: 0 | 1) => {
    if (target <= 1 || target >= view.lastPage) {
      steps.current?.querySelectorAll("button")[other]?.focus();
    }
    action(target, pageSize);
  };

  return (
    <nav
      {...rest}
      {...rootProps}
      aria-label={label}
      aria-busy={pending || undefined}
    >
      <div {...childProps("rowsPerPage")}>
        <span {...childProps("labelFull")} aria-hidden="true">
          {text.rowsPerPage}
        </span>
        <span {...childProps("labelShort")} aria-hidden="true">
          {text.rows}
        </span>
        <div {...childProps("pageSize")}>
          <Select
            aria-label={text.rowsPerPage}
            disabled={disabled}
            options={view.sizes.map((size) => ({
              label: String(size),
              value: String(size),
            }))}
            value={String(pageSize)}
            onValueChange={(value) => {
              if (Number(value) !== pageSize) {
                action(1, Number(value));
              }
            }}
          />
        </div>
      </div>
      <div {...childProps("position")}>
        {pending && <Spinner size="sm" label={text.loading} />}
        <span {...childProps("range")} aria-hidden="true">
          {text.range(view.from, view.to, total)}
        </span>
        <span {...childProps("spoken")} aria-live="polite">
          {text.rangeSpoken(view.from, view.to, total)}
        </span>
      </div>
      <div {...childProps("steps")} ref={steps}>
        <Button
          variant="ghost"
          iconOnly
          aria-label={text.previous}
          disabled={disabled || view.atFirst}
          onClick={() => stepTo(current - 1, 1)}
        >
          <ArrowLeftIcon size="md" />
        </Button>
        <Button
          variant="ghost"
          iconOnly
          aria-label={text.next}
          disabled={disabled || view.atLast}
          onClick={() => stepTo(current + 1, 0)}
        >
          <ArrowRightIcon size="md" />
        </Button>
      </div>
    </nav>
  );
};
