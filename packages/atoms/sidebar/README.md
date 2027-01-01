# Sidebar

A dumb, styled sidebar shell — sticky, full-height, scrollable flex
container. It renders an `<aside>` and applies no internal structure; the
consumer is responsible for composing whatever goes inside (logo, nav,
`NavItem`s, etc.). Below the `sm` breakpoint (40rem, a phone) it is as tall
as its content and does not stick, so `SidebarLayout` can stack it above
the page.

## Usage

```jsx
import { Sidebar } from "@behivetech/atoms.sidebar";
import { NavItem } from "@behivetech/atoms.nav-item";

<Sidebar>
  <div>My Logo</div>
  <nav>
    <NavItem href="/pages" icon="☰" active>
      Pages
    </NavItem>
  </nav>
</Sidebar>;
```

## On React Native

The native `Sidebar` is a column `View` with the same surface and text color; `style` is `className` there. The web's sticky, full-height, scrolling behavior has no native counterpart: give it a height (or `flex: 1`) in `style`, and put a `ScrollView` inside when the content can overflow.

React Native has no text inheritance. Text you pass straight in as `children` (a string or a number, alone or in a list or a fragment) is drawn by the sidebar, in a `Text` with the sidebar's color and the body type; a `Text` of your own gets nothing from it, so give it a color.
