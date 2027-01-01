# Gallery

A responsive masonry image grid that opens a swipeable, keyboard-navigable lightbox. Tiles keep each image's ratio, captions show in the lightbox only, and the lightbox is a fullscreen `Modal`.

## Usage

```jsx
import { Gallery } from "@behivetech/organisms.gallery";

<Gallery
  images={[
    {
      src: "data:image/svg+xml;utf8,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='1200'%20height='800'%3E%3Crect%20width='100%25'%20height='100%25'%20fill='hsl(200%2080%25%2055%25)'/%3E%3C/svg%3E",
      alt: "Living room",
      width: 1200,
      height: 800,
      caption: "The mural",
    },
    {
      src: "data:image/svg+xml;utf8,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='800'%20height='1200'%3E%3Crect%20width='100%25'%20height='100%25'%20fill='hsl(40%2080%25%2055%25)'/%3E%3C/svg%3E",
      alt: "Kitchen",
      width: 800,
      height: 1200,
    },
    {
      src: "data:image/svg+xml;utf8,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='1000'%20height='1000'%3E%3Crect%20width='100%25'%20height='100%25'%20fill='hsl(120%2080%25%2055%25)'/%3E%3C/svg%3E",
      alt: "Garden",
      width: 1000,
      height: 1000,
      caption: "The garden at dusk",
    },
  ]}
/>;
```

The `jsx` block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## Behavior

- **Columns.** `columns` is a number or `{ xs, md, lg }` (below 48rem, from 48rem, from 64rem). The default is `{ xs: 2, md: 3, lg: 4 }`. It is one list in `images[]` order, so Tab, reading and lightbox order agree; the grid drops each tile into the column that frees up first. All of it is CSS, so there is no reflow after hydration, and up to 8 columns are supported. The counts and each tile's row span reach the stylesheet as custom properties the component sets inline (`--gallery-cols-xs`, `--gallery-cols-md` and `--gallery-cols-lg` on the list, `--gallery-thumbnail-span` on a tile), so there is no modifier class per column count or row span.
- **Tall images.** A tile keeps its image's ratio up to about 3:1 (height over width). The row span is capped at 150 rows, so a taller image is cropped to that height in its thumbnail (`object-fit: cover`); the lightbox still shows the whole image. Crop very tall images before you pass them in if the thumbnail should show a particular part.
- **Lightbox.** Previous and Next are disabled on the first and last image; it does not wrap. ArrowLeft and ArrowRight step, Home and End jump, Escape closes. On close, focus returns to the thumbnail of the image showing at that moment.
- **Swipe.** A horizontal swipe past 50px, or a flick faster than 0.3px/ms, steps to the next or previous image. It uses pointer events and no dependency.
- **`renderImage`.** Pass `next/image` (or any `<img>`): `renderImage={(image, { sizes }) => <Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes={sizes} />}`. The gallery adds its own class to the element you return (merged with your `className`), which fits the image to the tile in the grid and to the stage in the lightbox, so the element must pass `className` on to the image it draws (`<img>` and `next/image` do); a `<picture>` or a wrapper gets the class on itself, and sizes its own image. The default is a plain lazy `<img>`.
- **Text.** The built-in English texts (`Close`, `Previous image`, ...) are replaceable through `labels`.
- **Empty.** An empty `images` array renders nothing; the page owns the empty state.

Styles: install the stylesheets of the packages it composes along with this one (`@behivetech/organisms.gallery/styles.css`, plus `atoms.modal`, `atoms.button`, `icons.base` and `atoms.spinner`). It reads the design tokens from `@behivetech/tokens`.

## On React Native

The native `Gallery` has the same `images`, `columns`, `renderImage`, `onOpenChange` and `labels` props, and opens a lightbox in a fullscreen `Modal`. Native simplifies what has no counterpart:

- **Grid.** Native has no CSS grid and no masonry, so every tile is a square cropped to fill it (the web keeps each image's ratio, up to about 3:1). The tiles are the rows of a `FlatList`, one column count of tiles to a row, so a long gallery mounts its rows a few at a time. `columns` follows the window width: `xs` below 768 dp, `md` from 768 dp and `lg` from 1024 dp.
- **Scrolling.** By default the gallery does not scroll (`scrollEnabled` is off): it sits inside your screen's `ScrollView` like any other view, and ends up with every tile mounted. For a long gallery, make it the scroller: pass `scrollEnabled` and give it a height (`style={{ flex: 1 }}`), and it keeps only the rows near the window mounted. Do not turn `scrollEnabled` on inside a `ScrollView` that scrolls the same way (React Native warns, and nothing is windowed).
- **Images.** Without `renderImage` the gallery draws a React Native `Image`: a thumbnail whose image fails shows `labels.unavailable`, and the lightbox shows a spinner while the image loads and `labels.failed` if it fails. An image drawn by your `renderImage` reports neither, so handle both there. `sizes` is an empty string.
- **Lightbox.** The images sit in a horizontal pager that opens on the pressed image: a swipe pages to the next or the previous one, and the counter, the caption and the Previous and Next buttons follow. The buttons scroll the pager, with no animation while the device asks for reduced motion, and a screen reader reads only the page showing. There is no arrow-key or Home and End navigation and no focus return to the thumbnail. The counter ("Image 4 of 12") is a polite live region on Android and is announced on iOS, so each step is heard.
- **Safe area.** The lightbox is a fullscreen `Modal`, which keeps clear of the notch, the status bar and the home indicator by itself: its top bar starts below the status bar and its steps end above the home indicator, from the insets of `react-native-safe-area-context` (an optional peer of `@behivetech/blocks.core`: `npx expo install react-native-safe-area-context`, with its `SafeAreaProvider` around the app). Without the library or its provider it fills the screen as before.
