import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, fireEvent } from "@testing-library/react";
import { NavItem } from "./nav-item.js";

const navItemCss = readFileSync(join(__dirname, "nav-item.block.css"), "utf8");

describe("NavItem", () => {
  it("takes the link color and the dense form through props", () => {
    render(
      <NavItem href="/a" color="primary" dense>
        Primary
      </NavItem>,
    );
    render(<NavItem href="/b">Plain</NavItem>);
    const primary = screen.getByRole("link", { name: "Primary" });

    expect(primary.className).toContain("BHT__NavItem--primary");
    expect(primary.className).toContain("BHT__NavItem--dense");
    expect(screen.getByRole("link", { name: "Plain" }).className).not.toMatch(
      /--(primary|dense)/,
    );
  });

  it("renders children", () => {
    render(<NavItem href="/pages">Hello</NavItem>);
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("applies additional className", () => {
    render(
      <NavItem href="/pages" className="custom">
        Content
      </NavItem>,
    );
    expect(screen.getByText("Content").className).toContain("custom");
  });

  it("renders as a link to the given href", () => {
    render(<NavItem href="/pages">Pages</NavItem>);
    expect(screen.getByRole("link", { name: "Pages" })).toHaveAttribute(
      "href",
      "/pages",
    );
  });

  it("renders the icon when provided", () => {
    render(
      <NavItem href="/pages" icon="☰">
        Pages
      </NavItem>,
    );
    expect(screen.getByText("☰")).toBeTruthy();
  });

  it("applies the active modifier class when active", () => {
    render(
      <NavItem href="/" active>
        Dashboard
      </NavItem>,
    );
    expect(screen.getByRole("link").className).toContain("active");
  });

  it("draws a ring in the primary color around the active pill, not only a tint (a 3:1 indicator)", () => {
    expect(navItemCss.replace(/\s+/g, " ")).toMatch(
      /\.BHT__NavItem--active\.BHT__NavItem \{[^}]*box-shadow: inset 0 0 0 2px var\(--md-sys-color-primary/,
    );
  });

  it("sets aria-current=page when active and leaves it off otherwise", () => {
    render(
      <>
        <NavItem href="/a" active>
          Current
        </NavItem>
        <NavItem href="/b">Other</NavItem>
      </>,
    );
    expect(screen.getByRole("link", { name: "Current" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Other" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("keeps a caller's own aria-current over the active default", () => {
    render(
      <NavItem href="/a" active aria-current="location">
        Here
      </NavItem>,
    );
    expect(screen.getByRole("link", { name: "Here" })).toHaveAttribute(
      "aria-current",
      "location",
    );
  });

  it("gives a passed aria-current=page the --active modifier too", () => {
    render(
      <NavItem href="/a" aria-current="page">
        Here
      </NavItem>,
    );
    expect(screen.getByRole("link", { name: "Here" }).className).toContain(
      "--active",
    );
  });

  it("gives aria-current=true the --active modifier too", () => {
    render(
      <NavItem href="/a" aria-current="true">
        Here
      </NavItem>,
    );
    expect(screen.getByRole("link", { name: "Here" }).className).toContain(
      "--active",
    );
  });

  it("leaves the --active modifier off when aria-current=false overrides active", () => {
    render(
      <NavItem href="/a" active aria-current={false}>
        Here
      </NavItem>,
    );
    const link = screen.getByRole("link", { name: "Here" });
    expect(link).toHaveAttribute("aria-current", "false");
    expect(link.className).not.toContain("--active");
  });

  it("renders the given child element instead of an anchor when asChild", () => {
    const RouterLink = ({ to, ...rest }: { to: string; children: string }) => (
      <a data-router-link="true" href={to} {...rest} />
    );
    render(
      <NavItem asChild active>
        <RouterLink to="/guide">Guide</RouterLink>
      </NavItem>,
    );
    const link = screen.getByRole("link", { name: "Guide" });
    expect(link).toHaveAttribute("data-router-link", "true");
    expect(link).toHaveAttribute("href", "/guide");
    expect(link).toHaveAttribute("aria-current", "page");
  });
  it("outlines the current item only in forced-colors mode, where the ring's box-shadow is removed", () => {
    expect(navItemCss).toMatch(
      /@media \(forced-colors: active\) \{\s*\.BHT__NavItem--active\.BHT__NavItem \{[^}]*outline: 2px solid currentColor;/,
    );
    expect(navItemCss).toMatch(
      /\.BHT__NavItem--active\.BHT__NavItem \{[^}]*box-shadow/,
    );
    // a focused current item keeps the focus ring in that mode: its rule is more specific and comes after the outline's
    expect(navItemCss).toMatch(
      /@media \(forced-colors: active\) \{\s*\.BHT__NavItem--active\.BHT__NavItem:focus-visible \{[^}]*outline-width: 3px;[^}]*outline-style: solid;[^}]*outline-offset: 2px;/,
    );
    expect(
      navItemCss.indexOf(".BHT__NavItem--active.BHT__NavItem:focus-visible"),
    ).toBeGreaterThan(navItemCss.indexOf("outline: 2px solid currentColor"));
  });
  it("is dimmed, announced as disabled and goes nowhere when disabled", async () => {
    const onClick = vi.fn();
    render(
      <NavItem href="/pages" disabled onClick={onClick}>
        Pages
      </NavItem>,
    );
    const link = screen.getByRole("link", { name: "Pages" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("tabindex", "-1");
    expect(link.className).toContain("disabled");
    link.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("makes a disabled router link given through asChild inert", async () => {
    const childClick = vi.fn(
      (event: { defaultPrevented: boolean }) => event.defaultPrevented,
    );
    const RouterLink = ({ to, ...rest }: { to: string; children: string }) => (
      <a
        href={to}
        {...rest}
        onClick={(event) => {
          childClick(event);
        }}
      />
    );
    render(
      <NavItem asChild disabled>
        <RouterLink to="/guide">Guide</RouterLink>
      </NavItem>,
    );
    const link = screen.getByRole("link", { name: "Guide" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("tabindex", "-1");
    // the disabled variant's `pointer-events: none` keeps every pointer away from the child
    expect(link.className).toContain("BHT__NavItem--disabled");
    expect(navItemCss).toMatch(
      /\.BHT__NavItem--disabled\.BHT__NavItem \{[^}]*pointer-events: none;/,
    );
    // a click that still arrives (Enter on a link a script focused) is cancelled, and the child's own handler never runs
    expect(fireEvent.click(link)).toBe(false);
    expect(childClick).not.toHaveBeenCalled();
    expect(
      fireEvent(
        link,
        new MouseEvent("auxclick", {
          bubbles: true,
          cancelable: true,
          button: 1,
        }),
      ),
    ).toBe(false);
  });
});
