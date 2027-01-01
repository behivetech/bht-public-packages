import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import {
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { Button } from "@behivetech/atoms.button";
import { Select } from "@behivetech/atoms.select";
import { Spinner } from "@behivetech/atoms.spinner";
import { pagination } from "./pagination.block.native";
import {
  DEFAULT_LABELS,
  DEFAULT_PAGE_SIZE_OPTIONS,
  readPagination,
  type PaginationLabels,
} from "./pagination-model";

export type { PaginationLabels } from "./pagination-model";

export interface PaginationProps extends Omit<ViewProps, "children" | "style"> {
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
  /** Shows a spinner beside the position while the page loads. The buttons stay usable */
  pending?: boolean;
  /** Makes the whole control inert */
  disabled?: boolean;
  /** The accessible name of the control; defaults to "Pagination" */
  label?: string;
  /** The texts, for translation; any left out keep their English default */
  labels?: Partial<PaginationLabels>;
  /** Forces the compact layout (the short "Rows" label, the position on the right); on a window narrower than 640 dp it is on by itself */
  compact?: boolean;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof pagination>;
}

/** The width in dp below which the control is compact: `maxSm`, the web's `max-width: 40rem` (16 dp to the rem). */
const PHONE_WIDTH = 640;
const PREVIOUS_GLYPH = "←";
const NEXT_GLYPH = "→";

/**
 * The React Native renderer of Pagination: the same block and the same props as the web one. The compact layout
 * is on in a window narrower than 640 dp, in place of the web's media query, and the arrows are text marks, as
 * `Notice`'s close mark is. The visible position carries the spoken text as its accessibility label.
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
  style,
  styles,
  ...rest
}: PaginationProps) => {
  const text = { ...DEFAULT_LABELS, ...labels };
  const view = readPagination(total, page, pageSize, pageSizeOptions);
  const current = Math.min(view.lastPage, Math.max(1, Math.floor(page)));
  const { width } = useWindowDimensions();
  const [rootProps, childProps] = useBlock(
    pagination,
    { compact: compact || width < PHONE_WIDTH },
    { style, styles },
  );

  return (
    <View {...rest} {...rootProps} accessibilityLabel={label}>
      <View {...childProps("rowsPerPage")}>
        <Text
          {...childProps("labelFull")}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {text.rowsPerPage}
        </Text>
        <Text
          {...childProps("labelShort")}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {text.rows}
        </Text>
        <View {...childProps("pageSize")}>
          <Select
            accessibilityLabel={text.rowsPerPage}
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
        </View>
      </View>
      <View {...childProps("position")}>
        {pending && <Spinner size="sm" label={text.loading} />}
        <Text
          {...childProps("range")}
          accessibilityLabel={text.rangeSpoken(view.from, view.to, total)}
          accessibilityLiveRegion="polite"
        >
          {text.range(view.from, view.to, total)}
        </Text>
      </View>
      <View {...childProps("steps")}>
        <Button
          variant="ghost"
          iconOnly
          accessibilityLabel={text.previous}
          disabled={disabled || view.atFirst}
          onPress={() => action(current - 1, pageSize)}
        >
          {PREVIOUS_GLYPH}
        </Button>
        <Button
          variant="ghost"
          iconOnly
          accessibilityLabel={text.next}
          disabled={disabled || view.atLast}
          onPress={() => action(current + 1, pageSize)}
        >
          {NEXT_GLYPH}
        </Button>
      </View>
    </View>
  );
};
