import { type ReactNode } from "react";

import "./table.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { table } from "./table.block.web";

export interface TableColumn<TRow> {
  /** Unique identity for this column; also used as the header cell's React key */
  key: string;
  /** Column header content */
  title: ReactNode;
  /** Reads a raw field off each row for this column, when no custom `render` is given */
  dataIndex?: keyof TRow;
  /** Renders a cell's content. Receives `row[dataIndex]` as `value` when `dataIndex` is set. */
  render?: (value: unknown, row: TRow) => ReactNode;
  /** Additional class name applied to every cell (header and body) in this column */
  className?: string;
}

export interface TableProps<TRow> {
  /** Column definitions, rendered left to right */
  columns: TableColumn<TRow>[];
  /** Rows to render, in the order given — Table does not sort, paginate, or filter */
  data: TRow[];
  /** Returns a stable, unique key for a row, used as its React key */
  rowKey: (row: TRow) => string;
  /** Additional class names to merge with the component root element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof table>;
}

/**
 * A bare data table — describe `columns` once (each with a `title` and either a
 * `dataIndex` or a custom `render`), pass `data`, get a `<table>` back. No sorting,
 * pagination, or empty-state handling — those are the consuming app's concern to add
 * around this, not props on the component itself.
 */
export const Table = <TRow,>({
  columns,
  data,
  rowKey,
  className,
  styles,
}: TableProps<TRow>) => {
  const [rootProps, childProps] = useBlock(table, {}, { className, styles });

  return (
    <table {...rootProps}>
      <thead>
        <tr {...childProps("row")}>
          {columns.map((column) => (
            <th
              key={column.key}
              {...childProps("headerCell", { className: column.className })}
            >
              {column.title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, index) => (
          <tr
            key={rowKey(row)}
            {...childProps("bodyRow", {
              // The body row keeps the `row` class beside its own, so a `styles.row` override and `BHT__Table__row` still reach it.
              className: childProps("row").className,
              position: { index, count: data.length },
            })}
          >
            {columns.map((column) => {
              const value = column.dataIndex
                ? row[column.dataIndex]
                : undefined;
              return (
                <td
                  key={column.key}
                  {...childProps("cell", { className: column.className })}
                >
                  {column.render
                    ? column.render(value, row)
                    : value !== undefined
                      ? String(value)
                      : null}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
