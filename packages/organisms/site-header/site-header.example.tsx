import { Button } from "@behivetech/atoms.button";
import { SiteHeader } from "./site-header.js";

const LINKS = [
  { href: "/guide", label: "Guide", current: true },
  { href: "/gallery", label: "Gallery" },
  { href: "/art", label: "Art" },
  { href: "/artists", label: "Artists" },
];

/** Brand, four links and no actions. Narrow the header below 64rem to get the menu button and Drawer. */
export const BasicSiteHeader = () => (
  <SiteHeader
    brand={<a href="/">Northwind</a>}
    links={LINKS}
    menuLabel="Menu"
  />
);

/** An action stays in the bar at every breakpoint. */
export const SiteHeaderWithActions = () => (
  <SiteHeader
    brand={<a href="/">Northwind</a>}
    links={LINKS}
    menuLabel="Menu"
    actions={<Button size="sm">Book direct</Button>}
  />
);
