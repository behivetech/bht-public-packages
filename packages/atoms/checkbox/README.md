# Checkbox

A bare checkbox control (built on Radix's `Checkbox`) — the Radix checkbox button is this component's own root element. It has no built-in label/hint/error; wrap it in `FormField` for that chrome.

## Usage

```jsx
import { Checkbox } from '@behivetech/atoms.checkbox';
import { FormField } from '@behivetech/forms.form-field';

const [checked, setChecked] = useState(false);

<Checkbox checked={checked} onCheckedChange={setChecked} />

<FormField label="Accept terms" htmlFor="terms" required>
  <Checkbox id="terms" required checked={checked} onCheckedChange={setChecked} />
</FormField>
```

Pass `invalid` (adds the `--invalid` modifier and sets `aria-invalid`) to visually mark the checkbox as invalid (pair with `FormField`'s `error` prop for the message).

## Click area on the web

The box is 16px, and an invisible click area around it makes it easier to hit: 24px square with a mouse, and 48px square under `pointer: coarse` (a finger). The mouse area stays inside the 24px a stacked checkbox is spaced at, so it never takes a click from a neighbor or from a link beside the box. The 48px touch area does reach 16px past the box on each side, so a list that stacks checkboxes gives each row 48px of height on touch (`@media (pointer: coarse) { min-height: 48px }`), or a tap near two rows can land on the wrong one. `pointer: coarse` follows the primary pointer, so a touchscreen laptop whose primary pointer is a mouse gets the mouse-sized areas.

## On React Native

The same `Checkbox` renders in an Expo app through the `react-native` export condition, with the same block and the same `checked`, `defaultChecked`, `onCheckedChange` and `invalid` props; `style` is `className` there.

- **Size and press target.** The box is 20 dp (the web's 16 px, sized for a mouse, is too small to see and to hit with a finger) in a 44 dp press target. A `hitSlop` of 12 dp on every side reaches the target and takes no room in the layout. React Native never extends a hit area past the parent's bounds, so where the checkbox sits at the edge of a row or a view, give it 12 dp of room there (a margin in `style`, or the parent's padding). Pass `hitSlop` to replace the block's.
- **`invalid` is announced.** It draws the error border, and because React Native has no invalid state, the checkbox says `invalidLabel` ("Invalid entry" by default; pass your translation) as its accessibility hint, before a hint of your own. Inside a `FormField`, the field announces the error text itself when it appears or changes.
- **Name.** A checkbox has no text of its own: give it an `accessibilityLabel`.
