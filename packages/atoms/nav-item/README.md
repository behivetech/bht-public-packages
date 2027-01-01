# NavItem

A single navigation link with an optional leading icon and active state. The
`active` modifier is applied on the component's own root element (per BEM),
so it can be dropped into any nav/sidebar layout.

## Usage

```jsx
import { NavItem } from "@behivetech/atoms.nav-item";

function Example() {
  const currentPath = "/pages";
  return (
    <NavItem href="/pages" icon="☰" active={currentPath.startsWith("/pages")}>
      Pages
    </NavItem>
  );
}
```

`color="primary"` draws the item in the link color (an active item keeps it), and `dense` makes the row as tall as its own line from the `md` breakpoint, for links stacked in a column such as a footer's; on a touch screen (`pointer: coarse`) a dense item is 48px high. `dense` is web only.

The click area is the item's own box with a mouse, so it never reaches a neighbor. On a touch screen it is 48px high: a list that stacks items closer than that gives each one 48px of room.

```jsx
<NavItem href="/terms" color="primary" dense>
  Terms
</NavItem>
```

## On React Native

The native `NavItem` is a `Pressable` with the link role, with the web's `icon`, `active` and `color` props (an active item is announced as selected). There is no `href` and no `asChild`: a native app has no anchor to render or router link to hand the props to, so navigate in `onPress`. An `icon` given as text is drawn in a `Text`. The item is 36 dp tall and reaches a 44 dp press target through its `hitSlop`; a `hitSlop` or a `role` you pass replaces the block's.
