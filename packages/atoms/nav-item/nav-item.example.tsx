import { NavItem } from "./nav-item.js";

export const BasicNavItem = () => (
  <NavItem href="/pages" icon="☰">
    Pages
  </NavItem>
);

export const ActiveNavItem = () => (
  <NavItem href="/" icon="⊞" active>
    Dashboard
  </NavItem>
);

/** `color="primary"` draws the item in the link color and `dense` makes its row as tall as its line from `md` up, for links stacked in a footer column. */
export const FooterNavItem = () => (
  <NavItem href="/terms" color="primary" dense>
    Terms
  </NavItem>
);

/** With `asChild`, a router link renders as the item; `active` marks it as the current route and sets `aria-current="page"`. */
export const AsChildNavItem = () => (
  <NavItem asChild active>
    <a href="/guide">Guide</a>
  </NavItem>
);
