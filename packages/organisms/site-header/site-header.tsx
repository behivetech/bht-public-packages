import {
  type ComponentProps,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@behivetech/atoms.button";
import { MenuIcon } from "@behivetech/icons.menu";
import { NavItem } from "@behivetech/atoms.nav-item";
import "./site-header.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { siteHeader } from "./site-header.block.web";
import {
  type SiteHeaderLink,
  type SiteHeaderLinkProps,
} from "./site-header-types.js";

export type { SiteHeaderLink, SiteHeaderLinkProps };

/** Loads the Drawer module; repeat calls share the one request. */
const loadDrawer = () =>
  import("@behivetech/atoms.drawer").then((module) => ({
    default: module.Drawer,
  }));

// The Drawer (Radix Dialog and its focus handling) is about 10 KB gzipped and
// opens only after a tap at phone width, so it is fetched on demand: ahead of
// the tap when the reader's pointer or focus reaches the menu button, and at
// the latest when the button is pressed.
const Drawer = lazy(loadDrawer);

/** Starts the request ahead of the tap; a failure here is retried by the tap itself. */
const prefetchDrawer = () => {
  loadDrawer().catch(() => undefined);
};

/** Props of the `SiteHeader` component. */
export interface SiteHeaderProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "children"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Brand slot at the start of the bar; rendered as given, so pass your own home link */
  brand: ReactNode;
  /** Navigation links: inline once the header itself is at least `64rem` wide (a container query), in a Drawer when narrower */
  links: SiteHeaderLink[];
  /** Optional actions that stay in the bar at every breakpoint, e.g. a booking button */
  actions?: ReactNode;
  /**
   * Component that renders each link, so a router link such as Next's `Link`
   * can be injected. Receives `href`, `children` and the item's props. Defaults to `a`.
   */
  linkComponent?: ElementType<SiteHeaderLinkProps>;
  /** Accessible name of the menu button, the navigation landmarks and the Drawer title, already translated */
  menuLabel: string;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof siteHeader>;
}

interface HeaderLinksProps {
  links: SiteHeaderLink[];
  linkComponent: ElementType<SiteHeaderLinkProps>;
  onNavigate?: () => void;
}

const HeaderLinks = ({
  links,
  linkComponent: LinkComponent,
  onNavigate,
}: HeaderLinksProps) => (
  <>
    {links.map(({ href, label, current }) => (
      <NavItem
        asChild
        key={`${href}:${label}`}
        active={current}
        onClick={onNavigate}
      >
        <LinkComponent href={href}>{label}</LinkComponent>
      </NavItem>
    ))}
  </>
);

interface MenuDrawerProps {
  links: SiteHeaderLink[];
  linkComponent: ElementType<SiteHeaderLinkProps>;
  menuLabel: string;
  navProps: ComponentProps<"nav">;
  onClose: () => void;
}

/** The Drawer that holds the links while the header is narrow; nothing shows while its code loads. */
const MenuDrawer = ({
  links,
  linkComponent,
  menuLabel,
  navProps,
  onClose,
}: MenuDrawerProps) => (
  <Suspense fallback={null}>
    <Drawer
      placement="right"
      title={menuLabel}
      headingLevel={2}
      padding="sm"
      onClose={onClose}
    >
      <nav aria-label={menuLabel} {...navProps}>
        <HeaderLinks
          links={links}
          linkComponent={linkComponent}
          onNavigate={onClose}
        />
      </nav>
    </Drawer>
  </Suspense>
);

interface HeaderMenuProps {
  links: SiteHeaderLink[];
  linkComponent: ElementType<SiteHeaderLinkProps>;
  menuLabel: string;
  styles?: StylesFor<typeof siteHeader>;
}

/**
 * Returns a ref for the menu button and puts focus back on it once the Drawer
 * closes. The Drawer returns focus itself, to the control a pointer pressed in
 * the last second or the focused one, but this menu opens only after the
 * Drawer's code has loaded, which on a slow connection takes longer, and then
 * the Drawer cannot tell which button opened it.
 */
const useReturnFocus = (isOpen: boolean) => {
  const menuButtonRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      menuButtonRef.current?.focus();
    }
  }, [isOpen]);

  return menuButtonRef;
};

/** Menu button and the Drawer it opens; shown only while the header is narrow. */
const HeaderMenu = ({
  links,
  linkComponent,
  menuLabel,
  styles,
}: HeaderMenuProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [, childProps] = useBlock(siteHeader, {}, { styles });
  const menuButtonRef = useReturnFocus(isMenuOpen);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <div {...childProps("menu")}>
      <Button
        variant="ghost"
        size="lg"
        iconOnly
        aria-label={menuLabel}
        aria-haspopup="dialog"
        aria-expanded={isMenuOpen}
        onPointerEnter={prefetchDrawer}
        onFocus={prefetchDrawer}
        onClick={(event) => {
          const button = event.currentTarget;

          // The menu counts as open (and `aria-expanded` turns true) only once
          // the Drawer's code is here, so assistive technology is never told
          // about a dialog that is not there yet. A failed request leaves the
          // menu closed, and the next tap asks again.
          loadDrawer()
            .then(() => {
              menuButtonRef.current = button;
              setIsMenuOpen(true);
            })
            .catch(() => undefined);
        }}
      >
        <MenuIcon />
      </Button>
      {isMenuOpen ? (
        <MenuDrawer
          links={links}
          linkComponent={linkComponent}
          menuLabel={menuLabel}
          navProps={childProps("drawerNav")}
          onClose={closeMenu}
        />
      ) : null}
    </div>
  );
};

/**
 * Site header with a brand slot, navigation links and optional actions. While
 * the header is at least `64rem` wide the links sit inline; narrower, a menu
 * button opens them in a right-hand `Drawer`, which keeps the links in reach of
 * one thumb on a phone. The switch follows the header's own width (a container
 * query), not the viewport.
 */
export const SiteHeader = ({
  className,
  brand,
  links,
  actions,
  linkComponent = "a",
  menuLabel,
  styles,
  ...rest
}: SiteHeaderProps) => {
  const [rootProps, childProps] = useBlock(
    siteHeader,
    {},
    { className, styles },
  );

  return (
    <header {...rest} {...rootProps}>
      <div {...childProps("bar")}>
        <div {...childProps("brand")}>{brand}</div>
        <div {...childProps("end")}>
          <nav aria-label={menuLabel} {...childProps("nav")}>
            <HeaderLinks links={links} linkComponent={linkComponent} />
          </nav>
          {actions ? <div {...childProps("actions")}>{actions}</div> : null}
          <HeaderMenu
            links={links}
            linkComponent={linkComponent}
            menuLabel={menuLabel}
            styles={styles}
          />
        </div>
      </div>
    </header>
  );
};
