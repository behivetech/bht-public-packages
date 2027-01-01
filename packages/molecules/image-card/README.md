# Image Card

A card with an image on top and a title, subtitle and meta row below, for artwork lists, artist tiles and booking previews. It composes `atoms.card` with no padding, so fill, border and corners are Card's.

## Usage

```jsx
import { ImageCard } from "@behivetech/molecules.image-card";

<ImageCard
  href="/art/blue-hour"
  media={
    <img src="/blue-hour.jpg" alt="Blue hour on the porch, oil on canvas" />
  }
  title="Blue hour on the porch"
  subtitle="Lena Park"
  meta="$480.00"
/>;
```

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## Behavior

- With `href`, the whole card is one link named by the title. Pass `linkComponent` (for example `next/link`) for client-side routing. Keep `meta` non-interactive: the link covers the card. Without `href` the card is static, with no hover or focus stop.
- The media box holds its `aspectRatio` (`4/5`, `1/1` or `3/2`) before the image loads. Give the image its descriptive `alt`.
- If an `<img>` in `media` fails to load, including before hydration, the box shows an image icon at the same ratio. The icon is labeled `unavailableLabel` ("Image unavailable") followed by the image's alt text. A new `src` on the image clears the failure, as long as `media` is the image element itself (an `<img>` or `next/image`).
- When `media` is one element, the card adds its fill-the-box class to it, merged with your own `className`: the element must pass `className` on to the image it draws (an `<img>` and `next/image` do). A `<picture>` or a wrapper gets the class on itself, so its own image needs its own styles (width, height and `object-fit: cover`).
- The card reads `src` from the root element of `media` only. Once the image fails it is replaced by the icon and can no longer be read, so a wrapper without a `src` prop, or a `<picture>`, never clears its failure. When `media` is one of those, give the card a `key` that changes with the image (for example `key={artwork.id}`).
- The title clamps at two lines and the subtitle at one. In a grid row the card fills the row's height and `meta` sits on its bottom edge.
- The hover glow reads `--brand-glow-violet` from `@behivetech/tokens`; it is transparent in Light. Glow is on the card, never on text.

## On React Native

The same `ImageCard` renders in an Expo app through the `react-native` export condition, built on the native `Card` with the same block. `media` is React Native's `Image` (or `expo-image`'s) element: the card sizes it to fill the media box, and if it calls `onError` the box swaps it for an image icon, labeled with `unavailableLabel` and the image's `alt`; a new `source` clears the failure. The image icon needs `react-native-svg`, an optional peer (install the version your Expo SDK names).

`href` and `onPress` replace the web's `href` and `linkComponent`: pressing the card calls `onPress`, then opens `href` through `Linking` when it has a URL scheme; a relative `href` only calls `onPress`, because there is no router to hand it to. A pressable card is a `link` (with `href`) or a `button`, named by a string `title` or by the `accessibilityLabel` you pass. `headingLevel` is web only. The title and the subtitle are drawn inside a `Text`, clamped at two lines and one.
