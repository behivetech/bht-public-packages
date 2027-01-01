# Toggle

A bare toggle/switch control (built on Radix's `Switch`) — the Radix switch button is this component's own root element. It has no built-in label/hint/error; wrap it in `FormField` for that chrome.

## Usage

```jsx
import { Toggle } from '@behivetech/atoms.toggle';
import { FormField } from '@behivetech/forms.form-field';

const [checked, setChecked] = useState(false);

<Toggle checked={checked} onCheckedChange={setChecked} />

<FormField label="Dark mode" htmlFor="dark-mode">
  <Toggle id="dark-mode" checked={checked} onCheckedChange={setChecked} />
</FormField>
```

Pass `invalid` (adds the `--invalid` modifier and sets `aria-invalid`) to visually mark the toggle as invalid (pair with `FormField`'s `error` prop for the message).

## On React Native

The same `Toggle` renders in an Expo app through the `react-native` export condition, with the same block and the same `checked`, `defaultChecked`, `onCheckedChange` and `invalid` props; `style` is `className` there. It is a `switch` that announces whether it is on. Name it with an `accessibilityLabel`, or wrap it in `FormField`.

- **Press target.** The track is 44 by 24 dp, as on the web, in a 44 by 44 dp press target. A `hitSlop` of 10 dp above and below reaches the target and takes no room in the layout. React Native never extends a hit area past the parent's bounds, so in a row no taller than the track, give it 10 dp of room above and below (a margin in `style`, or the row's padding). Pass `hitSlop` to replace the block's.
- **`invalid` is announced.** It draws the error outline, and because React Native has no invalid state, the toggle says `invalidLabel` ("Invalid entry" by default; pass your translation) as its accessibility hint, before a hint of your own.
- **Handlers.** Your `onPressIn`, `onPressOut`, `onHoverIn`, `onHoverOut`, `onFocus` and `onBlur` are called after the block's own.
