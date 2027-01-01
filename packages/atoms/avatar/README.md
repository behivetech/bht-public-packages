# Avatar

A picture, the initials of a name, or a fallback in a small circle or square; a picture that fails to load falls back to the initials.

## Usage

```jsx
import { Avatar } from "@behivetech/atoms.avatar";

<Avatar name="Camp Greenwood" shape="square" />;
```

Without `alt` the avatar is decorative and hidden from assistive technology, which is right when the name is written beside it. Pass `alt` when the avatar stands alone.

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.
