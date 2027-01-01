# All icons

Every icon behind one `Icon` component chosen by name, for the places where the name is data (a toolbar built from config). It depends on every icon package, so importing it loads the whole set.

## Usage

```jsx
import { Icon } from '@behivetech/icons.all';

<Icon name="trash" />
<Icon name="close" size="sm" />
```

Where the icon is known when you write the code, import that icon's own package (`@behivetech/icons.trash`) and load one glyph instead of the set. Its names are those of the icon packages; the list is refreshed whenever `pnpm gen icon` adds one.
