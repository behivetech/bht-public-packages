import { SiteFooter } from "./site-footer.js";

/** A footer with a brand, three link groups, contact content and a legal line. */
export const BasicSiteFooter = () => (
  <SiteFooter
    brand="Northwind"
    legal="© 2026 Northwind"
    groups={[
      {
        title: "Your stay",
        links: [
          { label: "House guide", href: "#guide" },
          { label: "Wifi", href: "#wifi" },
        ],
      },
      { title: "Art", links: [{ label: "The artists", href: "#artists" }] },
    ]}
  >
    <a href="mailto:hello@example.com">hello@example.com</a>
  </SiteFooter>
);

/** Without groups the footer shows only the brand and the legal line. */
export const BrandOnlySiteFooter = () => (
  <SiteFooter brand="Northwind" legal="© 2026 Northwind" />
);
