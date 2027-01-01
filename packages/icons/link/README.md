# Link icon

The link icon: a 24 by 24 stroke glyph that takes its color from the text around it.

## Usage

```jsx
import { LinkIcon } from '@behivetech/icons.link';

<LinkIcon />
<LinkIcon size="lg" titleAccess="Link" />
```

The icon is hidden from assistive technology unless it is named: pass `titleAccess` (rendered as the svg's `<title>`) or `aria-label`. It sizes through `size` (`sm`, `md`, `lg`, `xl`) with the stylesheet of `@behivetech/icons.base`, which the app imports once. The default export is the same component.
