# HeroBanner

A full-width hero section: a background image behind a headline, subtext and call-to-action links, aligned left, center or right.

## Usage

```jsx
import { HeroBanner } from "@behivetech/organisms.hero-banner";

<HeroBanner>Content</HeroBanner>;
```

## On React Native

The native `HeroBanner` draws its image in an `Image` that fills the banner, under a scrim view, with the same `headline`, `subtext`, `ctaButtons`, `align` and `phoneContentAlign` props. `imageUrl` is the URL as given: the web hands it to CSS as a custom property, which native does not use, and a window narrower than 640 dp shows `imageUrlPhone` in place of the web's media query. The scrim has the web's default darkness (the `--hero-banner-scrim-opacity` hook has no native counterpart: restyle the `scrim` child through `styles`), and the text over the image is white in either color scheme, as on the web. Without an image the banner is drawn in the scrim color under the same scrim, so the white text stays readable in both schemes, as on the web.

A call-to-action is a `Link` that opens an `href` with a URL scheme (`https:`, `mailto:`, `tel:`) through `Linking`. A native app has no router, so a relative `href` only reaches the new `onCtaPress(cta)` prop: navigate there. `children` given as a string are drawn as supporting text. The banner is as tall as its content, so it takes no safe-area inset: under a transparent status bar, pass the top inset as padding in `style`.
