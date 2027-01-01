# Layout Grid icon

The layout grid icon: a 24 by 24 stroke glyph that takes its color from the text around it.

## Usage

```jsx
import { LayoutGridIcon } from '@behivetech/icons.layout-grid';

<LayoutGridIcon />
<LayoutGridIcon size="lg" titleAccess="Layout Grid" />
```

The icon is hidden from assistive technology unless it is named: pass `titleAccess` (rendered as the svg's `<title>`) or `aria-label`. It sizes through `size` (`sm`, `md`, `lg`, `xl`) with the stylesheet of `@behivetech/icons.base`, which the app imports once. The default export is the same component.
