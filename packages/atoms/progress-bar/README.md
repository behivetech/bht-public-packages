# Progress Bar

A horizontal progress bar: a track, a fill, the percentage in bold and a short caption, with an accessible name and value text.

## Usage

```jsx
import { ProgressBar } from "@behivetech/atoms.progress-bar";

<ProgressBar
  label="Stories done"
  value={58}
  valueText="7 of 12 Stories done"
  caption="7 of 12"
/>;
```

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

- `value` is 0 to 100. The fill is a share of the track, and a value above 0 always shows a sliver, so a very small share is never invisible.
- `label` names the bar for a screen reader and `valueText` is what it says for the value ("7 of 12 Stories done"); without `valueText` it says the percentage.
- The bar never rests on color alone: the percentage is text (turn it off with `showValue={false}`) and `caption` adds a short visible text. With nothing to measure, show `value={0}`, `showValue={false}` and a caption such as "No Stories".
- Texts are props, so the caller translates them; the package holds none.
