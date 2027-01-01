# Notice

An inline message about a page or a form, in one shape for every tone (info, success, warning, error), with a tone stripe, an optional icon, a title and an optional dismiss button.

## Usage

```jsx
import { Notice } from "@behivetech/atoms.notice";

<Notice tone="warning" title="Offline">
  Notes are kept on this device and retrying.
</Notice>;
```

The error tone is announced at once (`role="alert"`); the others wait their turn (`role="status"`). Pass an icon that repeats the tone, so color never carries the meaning alone. For a message that disappears on its own, use `Toast`.

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.
