# Icon base

The shared builder and stylesheet for every `@behivetech/icons.*` package: `createIcon`, the factory each icon package builds its component with, and the stylesheet that sizes them. It holds no glyphs; each one is its own package, `@behivetech/icons.<name>`, so an app loads only the icons it renders.

## Usage

```jsx
import { CheckIcon } from '@behivetech/icons.check';
import '@behivetech/icons.base/styles.css';

<CheckIcon />
<CheckIcon size="lg" titleAccess="Done" />
```

Import the stylesheet once in the app. Icons use `stroke="currentColor"`, so they take the color of the text around them, and size through `size` (`sm`, `md`, `lg`, `xl`).

## Accessibility

An icon is decorative by default: `aria-hidden="true"` and `focusable="false"`. Name it with `titleAccess` (rendered as the svg's `<title>`) or `aria-label`/`aria-labelledby` and it becomes an image (`role="img"`). `ref` goes to the root svg, and any svg attribute passed overrides the defaults (`strokeWidth`, `viewBox`).

## React Native

The same icon packages render in an Expo app through the `react-native` export condition: `createIcon` draws the glyph with `react-native-svg` (an optional peer; install the version your Expo SDK names). `size` and `titleAccess` work as on the web, the icon takes the on-surface color unless you pass `color`, and without a name it is hidden from assistive technology. `aria-labelledby` works on Android only (iOS cannot label by reference).

## Making an icon

Run `pnpm gen icon <scope> <name> <svg> <visibility>` with the glyph's markup (or the path of an `.svg` file): it writes the package with its example (every glyph is tested in `@behivetech/icons.all`), and refreshes `@behivetech/icons.all`, the name-keyed `Icon` for the places where the name is data. The markup may hold geometry only (paths, shapes, groups, gradients and clip paths); script, style, `{ }` expressions, namespaced names and links that leave the svg are refused.
