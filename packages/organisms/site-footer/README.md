# Site Footer

Site footer with a brand, grouped navigation links, free content and a legal line; the groups stack on small screens and sit in columns from the medium breakpoint.

## Usage

```jsx
import { SiteFooter } from "@behivetech/organisms.site-footer";

<SiteFooter
  brand="Northwind"
  legal="© 2026 Northwind"
  groups={[
    { title: "Art", links: [{ label: "The artists", href: "/artists" }] },
  ]}
/>;
```

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## On React Native

The native `SiteFooter` has the same `brand`, `groups`, `legal` and `children` props. Groups stack on a phone and sit in columns from 768 dp, and the links of a group wrap in a row, each in a 44 dp-tall target. There is no `linkComponent`: a link is a `NavItem` with no `href`, and pressing it calls `onLinkPress(link)`, where the app navigates or opens the address with `Linking`. A `brand`, `legal` or `children` that holds text (a string, or strings in an array or fragment) is drawn in a `Text`. The footer is a `contentinfo` landmark; over the home indicator, pass the bottom inset as padding in `style`.
