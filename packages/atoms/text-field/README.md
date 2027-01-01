# TextField

A bare text input — the native `<input>` is this component's own root element. It has no built-in label/hint/error; wrap it in `FormField` for that chrome. Works standalone too — not every input needs the full form suite.

## Usage

```jsx
import { TextField } from '@behivetech/atoms.text-field';
import { FormField } from '@behivetech/forms.form-field';

const [value, setValue] = useState('');

<TextField value={value} onChange={(e) => setValue(e.target.value)} />

<FormField label="Email" htmlFor="email" hint="We'll never share this">
  <TextField id="email" type="email" />
</FormField>
```

Pass `invalid` (adds the `--invalid` modifier and sets `aria-invalid`) to visually mark the field as invalid (pair with `FormField`'s `error` prop for the message).

## Icon and clear button

Two optional props draw inside the field's border; with neither, the field is the bare `<input>` as before.

```jsx
<TextField
  aria-label="Search"
  icon={<SearchIcon size="sm" />}
  allowClear
  value={value}
  onChange={(e) => setValue(e.target.value)}
/>
```

- `icon` is drawn before the text. It is decorative and hidden from assistive technology, so the field still needs its own label (`aria-label`, or `FormField`).
- `allowClear` shows a clear button while the field has a value. It empties the field through `onChange` (`onChangeText` on React Native), so controlled and uncontrolled fields both work, and focus stays in the field. It is not shown on a disabled or read-only field. Name it for your language with `clearLabel` (default "Clear").

## On React Native

The same `TextField` renders in an Expo app through the `react-native` export condition, as a `TextInput` in the same block; `style` is `className` there, and it takes `TextInput`'s props.

- **Height and text position.** The field is at least 44 dp tall (the web's is 2.5rem), and its text is centered by the equal top and bottom padding. It has no `lineHeight` on native, and you should not give it one in `style`: a one-line iOS input with a line height drops its text to the bottom of the field while it is edited.
- **Focus and disabled.** A focused field takes the primary border with an inner outline (the web's focus ring); an invalid one keeps the error color. `disabled`, or `editable={false}`, makes the field uneditable, dims it and announces it as disabled.
- **`invalid` is announced.** It draws the error border, and because React Native has no invalid state, the field says `invalidLabel` ("Invalid entry" by default; pass your translation) as its accessibility hint, before a hint of your own. Inside a `FormField`, the field announces the error text itself when it appears or changes.
- **Name.** React Native has no `htmlFor`: give the field an `accessibilityLabel`.
- **Icon and clear.** `icon` may be an element or text; text is drawn in a `Text` in the muted color. The clear button is a `Pressable` named by `clearLabel` with a text mark, and it calls `onChangeText("")`.
