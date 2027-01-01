import { type ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { SiteFooter } from "./site-footer.js";

const GROUPS = [
  {
    title: "Your stay",
    links: [
      { label: "House guide", href: "/guide" },
      { label: "Wifi", href: "/wifi" },
    ],
  },
  { title: "Art", links: [{ label: "The artists", href: "/artists" }] },
];

describe("SiteFooter", () => {
  it("exposes the contentinfo landmark", () => {
    render(<SiteFooter groups={GROUPS} />);
    expect(screen.getByRole("contentinfo")).toBeTruthy();
  });

  it("renders a heading and links for each group", () => {
    render(<SiteFooter groups={GROUPS} />);
    expect(screen.getByRole("heading", { name: "Your stay" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Art" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Wifi" }).getAttribute("href"),
    ).toBe("/wifi");
  });

  it("renders brand, children and legal", () => {
    render(
      <SiteFooter brand="Northwind" legal="© 2026">
        hello@example.com
      </SiteFooter>,
    );
    expect(screen.getByText("Northwind")).toBeTruthy();
    expect(screen.getByText("hello@example.com")).toBeTruthy();
    expect(screen.getByText("© 2026")).toBeTruthy();
  });

  it("renders no heading when groups is empty", () => {
    render(<SiteFooter groups={[]} brand="Northwind" />);
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("renders no heading for a group with no links", () => {
    render(<SiteFooter groups={[{ title: "Empty", links: [] }, ...GROUPS]} />);
    expect(screen.queryByRole("heading", { name: "Empty" })).toBeNull();
    expect(screen.getAllByRole("heading")).toHaveLength(2);
  });

  it("applies additional className", () => {
    render(<SiteFooter className="custom" />);
    expect(screen.getByRole("contentinfo").className).toContain("custom");
  });

  it("forwards linkComponent to every link", () => {
    const CustomLink = ({
      href,
      className,
      children,
    }: {
      href?: string;
      className?: string;
      children?: ReactNode;
    }) => (
      <a data-custom="true" href={href} className={className}>
        {children}
      </a>
    );
    render(<SiteFooter groups={GROUPS} linkComponent={CustomLink} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(3);
    links.forEach((link) => {
      expect(link).toHaveAttribute("data-custom", "true");
      expect(link.className).toContain("BHT__NavItem");
    });
  });

  it("draws each link in the link color, in the dense NavItem form", () => {
    render(<SiteFooter groups={GROUPS} />);
    const links = screen.getAllByRole("link");

    expect(links.length).toBeGreaterThan(0);
    links.forEach((link) => {
      expect(link.className).toContain("BHT__NavItem--primary");
      expect(link.className).toContain("BHT__NavItem--dense");
    });
  });

  it("leaves the group title without the link color", () => {
    render(<SiteFooter groups={GROUPS} />);

    screen.getAllByRole("heading").forEach((heading) => {
      expect(heading.className).not.toContain("BHT__NavItem");
    });
  });
});
