# SidebarLayout

A dumb CSS Grid skeleton with sidebar, topbar, and content regions. It has no
opinion on what the sidebar or topbar contain — the elements passed in are
responsible for their own `grid-area: sidebar` / `grid-area: topbar`
placement (e.g. via `@behivetech/atoms.sidebar`).

Sidebar width, topbar height, and content max-width, padding and background are configurable via CSS
custom properties, each with a sensible default:

- `--sidebar-layout-sidebar-width` (default `13.75rem`)
- `--sidebar-layout-topbar-height` (default `3.5rem`)
- `--sidebar-layout-content-max-width` (default `75rem`)
- `--sidebar-layout-content-padding` (default `var(--spacing-8)`)
- `--sidebar-layout-content-background` (default the background role)

Below the `sm` breakpoint (40rem, a phone) the layout stacks: the topbar stays the top row, the sidebar runs the full width under it, and the content follows, and `@behivetech/atoms.sidebar` is then as tall as its content instead of the screen.

On a wide screen the tab and reading order is the topbar first, then the sidebar, then the content (the header-first convention): the topbar is first in the source on every width, and the grid only places it beside the sidebar.

## Usage

```jsx
import { SidebarLayout } from "@behivetech/templates.sidebar-layout";
import { Sidebar } from "@behivetech/atoms.sidebar";
import { NavItem } from "@behivetech/atoms.nav-item";

function Example() {
  return (
    <SidebarLayout
      sidebar={
        <Sidebar>
          <NavItem href="#" active>
            Pages
          </NavItem>
          <NavItem href="#">Media</NavItem>
        </Sidebar>
      }
      topbar={<header style={{ padding: "0.75rem 1rem" }}>Topbar</header>}
    >
      Page content
    </SidebarLayout>
  );
}
```

## On React Native

The native `SidebarLayout` is a row: the `sidebar` in a column 13.75rem (220 dp) wide, the web's default track, then a main column that holds the `topbar` over a scrolling content area (a `ScrollView` with the `main` role). The `--sidebar-layout-*` hooks have no native counterpart: restyle through `styles`. On a phone (a window narrower than `sm`, 640 dp) it stacks the topbar first, then the sidebar, full width, then the content, as the web does. The sidebar then takes the height of its content and the content area the rest, so keep a phone's sidebar short (a row of links, or a button that opens a `Drawer`), or limit the height of the `side` child through `styles` and scroll the sidebar inside it. Crossing that width (turning a phone from portrait to landscape, for example) changes which views hold the topbar, sidebar and content, so React mounts them again: state kept inside them, such as an uncontrolled input's text or a scroll position, starts over. Keep such state above the layout, or in controlled inputs. The content area is painted in the background color of the scheme, and native has no text inheritance: text you pass straight in as `children` (a string or a number, alone or in a list or a fragment) is drawn by the layout, in a `Text` with the on-background color and the body type, but a `Text` you put in it does not take `onBackground`, so give it a color (default black text is unreadable in the dark scheme). Pass the safe-area insets of your own library as padding in `style`; the package depends on none.
