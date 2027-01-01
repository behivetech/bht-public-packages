# Site Header

A site header with a brand slot, navigation links and optional actions; once the header itself is at least `64rem` wide the links sit inline, and narrower a menu button opens them in a right-hand Drawer.

## Usage

```jsx
<SiteHeader
  brand={<a href="/">Northwind</a>}
  links={[
    { href: "/guide", label: "Guide", current: true },
    { href: "/gallery", label: "Gallery" },
  ]}
  menuLabel="Menu"
/>
```

Pass `linkComponent` (for example Next's `Link`) to render the links through your router. The package ships no `"use client"`: it keeps the menu open state, so re-export it from your app's client boundary file.

The Drawer's Close button keeps its fixed English "Close" label.

The root is an inline-size container, so it needs a definite width: as a flex item without a width, or under `align-items: center`, give it `width: 100%` or it collapses.

## On React Native

The native `SiteHeader` has the same `brand`, `links`, `actions` and `menuLabel` props. While the window is at least 1024 dp wide the links sit in the bar; narrower, a menu button opens them in a right-hand `Drawer`. The web switches on the header's own width (a container query), which native has no counterpart of, so this follows the window width.

There is no `linkComponent`: a link is a `NavItem` with no `href`, and pressing it calls `onLinkPress(link)` (after closing the `Drawer`), where the app navigates. The link marked `current` is announced as selected. A string `brand` or `actions` is drawn in a `Text`. The header is a `banner` landmark; under a transparent status bar, pass the top inset as padding in `style`.
