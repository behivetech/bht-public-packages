# Select

A bare select control (built on Radix's `Select`) — the Radix trigger button is this component's own root element. It has no built-in label/hint/error; wrap it in `FormField` for that chrome.

## Usage

```jsx
import { Select } from '@behivetech/atoms.select';
import { FormField } from '@behivetech/forms.form-field';

const [value, setValue] = useState('');
const roleOptions = [
  { label: 'Editor', value: 'editor' },
  { label: 'Admin', value: 'admin' },
];

<Select
  aria-label="Color"
  placeholder="Choose a color"
  options={[
    { label: 'Red', value: 'red' },
    { label: 'Green', value: 'green' },
    { label: 'Blue', value: 'blue' },
  ]}
  value={value}
  onValueChange={setValue}
/>

<FormField label="Role" htmlFor="role">
  <Select id="role" options={roleOptions} value={value} onValueChange={setValue} />
</FormField>
```

Pass `invalid` (adds the `--invalid` modifier and sets `aria-invalid`) to visually mark the field as invalid (pair with `FormField`'s `error` prop for the message).

The control is a `combobox`, which needs an accessible name that its options cannot give: a `<label for>` (`FormField` with `htmlFor` and the Select's `id`), a `<label>` around it, an `aria-label` or an `aria-labelledby`. The types cannot ask for one, since a label names it from outside its props, so development warns in the console when the rendered control has none.

## On React Native

The same `Select` renders in an Expo app through the `react-native` export condition, with the same block and the same `options`, `value`, `defaultValue`, `onValueChange`, `placeholder` and `invalid` props; `style` is `className` there. The control is a `combobox` that opens the options as a sheet in React Native's `Modal`, with no animation: a tap outside it and the Android back button close it, choosing an option closes it, and a screen reader stays inside it. Web only: `required` and `name` (a native control is not in a form) have no effect. `invalid` draws the error border and is announced: React Native has no invalid state, so the control says `invalidLabel` ("Invalid entry" by default; pass your translation) as its accessibility hint, before a hint of your own. Your `onPressIn`, `onPressOut`, `onHoverIn`, `onHoverOut`, `onFocus` and `onBlur` are called after the block's own, and a `hitSlop` you pass is the control's. Name the control with an `accessibilityLabel` (a native `FormField` draws its label beside the control but does not name it): development warns when no `accessibilityLabel`, `aria-label`, `accessibilityLabelledBy` or `aria-labelledby` reaches it.

The control announces the chosen label as its value, after its `accessibilityLabel`, and shows the chosen option's `swatch` beside the label. The sheet sits 16 dp inside the safe area, above the home indicator, by itself: the insets of `react-native-safe-area-context` (an optional peer of `@behivetech/blocks.core`: `npx expo install react-native-safe-area-context`, with its `SafeAreaProvider` around the app) are its margin. An edge's own margin in `sheetStyle` still wins (`marginBottom`; React Native ranks the `margin` shorthand below an edge's own property, so it does not), and without the library or its provider the sheet sits 16 dp above the bottom of the screen as before. A toast that is shown while the sheet is open is drawn above it, inside the view VoiceOver stays in, so a screen reader reaches it.
