import { type AnchorHTMLAttributes } from "react";

/** One link in a footer group. */
export interface SiteFooterLink {
  /** Link text */
  label: string;
  /** Destination URL */
  href: string;
}

/** Props the footer passes to `linkComponent` for every link. */
export type SiteFooterLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
};

/** A titled list of links. */
export interface SiteFooterGroup {
  /** Group heading; rendered as an h2 */
  title: string;
  /** Links in the group; a group with none renders nothing */
  links: SiteFooterLink[];
}
