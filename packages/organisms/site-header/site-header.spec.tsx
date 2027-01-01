import { forwardRef } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SiteHeader, type SiteHeaderLinkProps } from "./site-header.js";

const LINKS = [
  { href: "/guide", label: "Guide", current: true },
  { href: "/gallery", label: "Gallery" },
];

const renderHeader = (props: Partial<Parameters<typeof SiteHeader>[0]> = {}) =>
  render(
    <SiteHeader
      brand={<a href="/">Northwind</a>}
      links={LINKS}
      menuLabel="Menu"
      {...props}
    />,
  );

describe("SiteHeader", () => {
  it("renders the brand, the links and the actions in a banner", () => {
    renderHeader({ actions: <button type="button">Book direct</button> });
    expect(screen.getByRole("banner")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Northwind" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Gallery" })).toHaveAttribute(
      "href",
      "/gallery",
    );
    expect(screen.getByRole("button", { name: "Book direct" })).toBeTruthy();
  });

  it("renders the inline navigation landmark named by menuLabel", () => {
    renderHeader({ menuLabel: "Main menu" });
    expect(screen.getByRole("navigation", { name: "Main menu" })).toBeTruthy();
  });

  it("marks only the current link with aria-current=page", () => {
    renderHeader();
    expect(screen.getByRole("link", { name: "Guide" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Gallery" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("opens a Drawer listing the links when the menu button is pressed", async () => {
    renderHeader();
    const menuButton = screen.getByRole("button", { name: "Menu" });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).toBeNull();

    await userEvent.click(menuButton);

    const dialog = await screen.findByRole("dialog", { name: "Menu" });
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    expect(
      within(dialog).getByRole("heading", { level: 2, name: "Menu" }),
    ).toBeTruthy();
    expect(within(dialog).getByRole("link", { name: "Guide" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(dialog).getByRole("link", { name: "Gallery" })).toBeTruthy();
  });

  it("moves focus into the Drawer on open", async () => {
    renderHeader();
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    const dialog = await screen.findByRole("dialog", { name: "Menu" });
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("closes the Drawer on Escape and returns focus to the menu button", async () => {
    renderHeader();
    const menuButton = screen.getByRole("button", { name: "Menu" });
    await userEvent.click(menuButton);
    await screen.findByRole("dialog", { name: "Menu" });
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(menuButton).toHaveFocus();
  });

  it("closes the Drawer from its Close button", async () => {
    renderHeader();
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    await userEvent.click(await screen.findByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes the Drawer when a link in it is followed", async () => {
    // Keeps jsdom from attempting a real navigation; the header's own onClick
    // still runs first, which is what this test asserts.
    const NonNavigatingLink = forwardRef<
      HTMLAnchorElement,
      SiteHeaderLinkProps
    >(({ onClick, ...props }, ref) => (
      <a
        {...props}
        ref={ref}
        onClick={(event) => {
          onClick?.(event);
          event.preventDefault();
        }}
      />
    ));
    NonNavigatingLink.displayName = "NonNavigatingLink";
    renderHeader({ linkComponent: NonNavigatingLink });
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    const dialog = await screen.findByRole("dialog", { name: "Menu" });
    await userEvent.click(
      within(dialog).getByRole("link", { name: "Gallery" }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("renders every link through linkComponent, with aria-current on the current one", async () => {
    const RouterLink = forwardRef<HTMLAnchorElement, SiteHeaderLinkProps>(
      (props, ref) => <a {...props} ref={ref} data-router-link="true" />,
    );
    RouterLink.displayName = "RouterLink";
    renderHeader({ linkComponent: RouterLink });

    const guide = screen.getByRole("link", { name: "Guide" });
    expect(guide).toHaveAttribute("data-router-link", "true");
    expect(guide).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Gallery" })).toHaveAttribute(
      "data-router-link",
      "true",
    );

    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    const dialog = await screen.findByRole("dialog", { name: "Menu" });
    expect(within(dialog).getByRole("link", { name: "Guide" })).toHaveAttribute(
      "data-router-link",
      "true",
    );
  });
});
