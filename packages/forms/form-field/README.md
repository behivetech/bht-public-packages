# FormField

Dumb wrapper that provides label + hint/error + required-marker layout around any form control (`Checkbox`, `Input`, `Textarea`, `Select`, `Toggle`, ...) — the same job AntD's `Form.Item` does. The control itself owns none of this chrome; it just needs an `id` matching `htmlFor`.

## Usage

```jsx
import { FormField } from '@behivetech/forms.form-field';
import { Checkbox } from '@behivetech/atoms.checkbox';

<FormField label="Accept terms" htmlFor="terms" required>
  <Checkbox id="terms" />
</FormField>

<FormField label="Email" htmlFor="email" hint="We'll never share this">
  <input id="email" type="email" />
</FormField>

<FormField label="Email" htmlFor="email" error="A valid email is required">
  <input id="email" type="email" />
</FormField>
```

`hint` is hidden whenever `error` is present. If `label`, `hint`, and `error` are all omitted, `FormField` renders as a plain wrapper around `children`.

**Known limitation**: `FormField` does not set `aria-describedby` on the control for you. With `htmlFor` set it gives the hint the id `<htmlFor>-hint` and the error the id `<htmlFor>-error`: pass `aria-describedby` with that id on the control yourself (the hint is not rendered while an error is shown, so point at the error id then).
