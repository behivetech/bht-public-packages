import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { table } from "./table.block.native";
import type { TableColumn } from "./table";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { TableColumn } from "./table";

export interface TableProps<TRow> extends Omit<
  ViewProps,
  "style" | "children"
> {
  /** Column definitions, rendered left to right; each column takes an equal share of the width */
  columns: TableColumn<TRow>[];
  /** Rows to render, in the order given — Table does not sort, paginate, or filter */
  data: TRow[];
  /** Returns a stable, unique key for a row, used as its React key */
  rowKey: (row: TRow) => string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof table>;
}

/**
 * Whether a cell draws in a `Text` that carries the cell's look: it holds text (raw text must sit in a `Text`), or
 * it is empty. A cell of elements only is a `View`.
 */
const isTextCell = (content: ReactNode): boolean =>
  content === null ||
  content === undefined ||
  typeof content === "boolean" ||
  holdsText(content);

/**
 * The React Native renderer of Table: a `View` of rows, each a row of cells that share the width equally. A cell
 * whose content holds text (a string or number, alone or in an array or fragment) is a `Text` carrying the cell's
 * own styles, so a `Text` of yours inside keeps its own color; a `render` that returns only elements gets a `View`
 * with the cell's box (its text properties reach only what you render inside, as React Native has no inheritance
 * through a `View`). The web's row hover layer and the missing border under the last row are not
 * drawn. A column's web `className` is ignored: pass `styles` to restyle.
 */
export const Table = <TRow,>({
  columns,
  data,
  rowKey,
  style,
  styles,
  ...rest
}: TableProps<TRow>) => {
  const [rootProps, childProps] = useBlock(table, {}, { style, styles });

  return (
    <View role="table" {...rest} {...rootProps}>
      <View role="row" {...childProps("row")}>
        {columns.map((column) => (
          <Text
            key={column.key}
            role="columnheader"
            {...childProps("headerCell")}
          >
            {column.title}
          </Text>
        ))}
      </View>
      {data.map((row) => (
        <View
          key={rowKey(row)}
          role="row"
          // A body row is a `row` on native: `bodyRow` only adds the web's row-position rules, which native has none of.
          {...childProps("row")}
        >
          {columns.map((column) => {
            const value = column.dataIndex ? row[column.dataIndex] : undefined;
            const content = column.render
              ? column.render(value, row)
              : value !== undefined
                ? String(value)
                : null;

            return isTextCell(content) ? (
              <Text key={column.key} role="cell" {...childProps("cell")}>
                {content}
              </Text>
            ) : (
              <View key={column.key} role="cell" {...childProps("cell")}>
                {content}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
};
