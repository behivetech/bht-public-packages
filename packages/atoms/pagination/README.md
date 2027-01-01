# Pagination

Pagination for a list or a table: the rows on show out of the total, a rows-per-page choice, and previous and next page buttons.

## Usage

```jsx
import { Pagination } from "@behivetech/atoms.pagination";

<Pagination
  total={112}
  page={2}
  pageSize={25}
  action={(page, pageSize) => load(page, pageSize)}
/>;
```

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

- It is controlled: the caller holds `page` and `pageSize` and updates them when `action` is called, at once, before the rows arrive. `pending` shows a spinner beside the position while they load; the buttons stay usable and focus stays on the button pressed.
- Choosing another rows-per-page calls `action(1, newSize)`. There are no numbered page buttons and no jump-to-page field.
- It is a navigation landmark named by `label` (default "Pagination"). A screen reader hears "Rows 26 to 50 of 112" and the position is announced as it changes.
- Below the `sm` breakpoint (or with `compact`) the label is the short "Rows" and the position sits on the right; a screen reader still hears "Rows per page".
- Texts are English by default; pass `labels` to translate them. `range` and `rangeSpoken` are functions of the first row, the last row and the total.
- Whether to show it at all is the screen's decision: for a list that fits one page, do not render it.
