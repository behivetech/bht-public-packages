import { type AnchorHTMLAttributes } from "react";

/** One navigation link of the header. */
export interface SiteHeaderLink {
  /** Destination of the link */
  href: string;
  /** Visible text of the link, already translated */
  label: string;
  /** Marks the link for the current page: renders `aria-current="page"` */
  current?: boolean;
}

/** Props the header passes to `linkComponent` for every link. */
export type SiteHeaderLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
};
