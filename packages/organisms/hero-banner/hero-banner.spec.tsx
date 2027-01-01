import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import { HeroBanner } from "./hero-banner.js";

describe("HeroBanner", () => {
  it("renders headline", () => {
    render(<HeroBanner headline="Welcome" />);
    expect(screen.getByRole("heading", { name: "Welcome" })).toBeTruthy();
  });

  it("renders subtext", () => {
    render(<HeroBanner subtext="Supporting text" />);
    expect(screen.getByText("Supporting text")).toBeTruthy();
  });

  it("renders every entry in ctaButtons", () => {
    render(
      <HeroBanner
        ctaButtons={[
          { label: "Get started", href: "https://example.com" },
          {
            label: "Read the docs",
            href: "https://docs.example.com",
            variant: "secondary",
          },
        ]}
      />,
    );
    expect(
      screen.getByRole("link", { name: "Get started" }).getAttribute("href"),
    ).toBe("https://example.com");
    expect(
      screen.getByRole("link", { name: "Read the docs" }).getAttribute("href"),
    ).toBe("https://docs.example.com");
  });

  it("skips a half-filled button rather than rendering a dead link", () => {
    // An author adds a button, types the label, and saves before pasting the
    // URL. That row is stored as-is, so the component has to cope with it.
    render(
      <HeroBanner
        ctaButtons={[
          { label: "Get started", href: "https://example.com" },
          { label: "Not finished yet" },
        ]}
      />,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByText("Not finished yet")).toBeNull();
  });

  it("renders children", () => {
    render(<HeroBanner>Hello</HeroBanner>);
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("applies additional className to root element", () => {
    const { container } = render(<HeroBanner className="custom" />);
    expect(container.firstElementChild?.className).toContain("custom");
  });

  it("applies the align modifier to the root element", () => {
    const { container } = render(<HeroBanner align="left" />);
    expect(container.firstElementChild?.className).toContain(
      "BHT__HeroBanner--align-left",
    );
  });

  it("passes the desktop and phone images as custom properties, not as a background", () => {
    const { container } = render(
      <HeroBanner imageUrl="/wide.png" imageUrlPhone="/tall.png" />,
    );
    const root = container.firstElementChild as HTMLElement;

    expect(root.style.getPropertyValue("--hero-banner-image")).toBe(
      'url("/wide.png")',
    );
    expect(root.style.getPropertyValue("--hero-banner-image-phone")).toBe(
      'url("/tall.png")',
    );
    expect(root.style.backgroundImage).toBe("");
  });

  it("keeps a URL with a space inside one quoted url() value, encoding a parenthesis", () => {
    const { container } = render(
      <HeroBanner imageUrl="https://cdn.example.com/a (1).jpg" />,
    );
    const root = container.firstElementChild as HTMLElement;

    expect(root.style.getPropertyValue("--hero-banner-image")).toBe(
      'url("https://cdn.example.com/a %281%29.jpg")',
    );
  });

  it("cannot be made to add declarations to the hero by its image URL (server render)", () => {
    const html = renderToString(
      <HeroBanner imageUrl="https://x.example.com/a.jpg);position:fixed;inset:0;z-index:9999;--x:(" />,
    );

    // the style holds the one custom property, and the whole URL stays inside its quoted string
    const style = /style="([^"]*)"/.exec(html)?.[1];

    expect(style).toMatch(/^--hero-banner-image:url\(&quot;.*&quot;\)$/);
    expect(style).toContain(
      "a.jpg%29;position:fixed;inset:0;z-index:9999;--x:%28&quot;)",
    );
  });

  it("sets no style when there is no image", () => {
    const { container } = render(<HeroBanner />);

    expect(container.firstElementChild?.getAttribute("style")).toBeNull();
  });

  it("adds the phone-bottom modifier only when asked", () => {
    const { container, rerender } = render(<HeroBanner />);

    expect(container.firstElementChild?.className).not.toContain(
      "phone-bottom",
    );
    rerender(<HeroBanner phoneContentAlign="bottom" />);
    expect(container.firstElementChild?.className).toContain(
      "BHT__HeroBanner--phone-bottom",
    );
  });

  /**
   * `childProps("x")` names a child of the block, and the class it gives is `BHT__HeroBanner__x`
   * whether or not the block styles it. Nothing at runtime catches a name the block lacks (vitest
   * reads no CSS), so this asserts against the source: every child the component renders has a rule
   * in the block's compiled CSS.
   */
  it("declares a rule for every child class the component renders", () => {
    const dir = import.meta.dirname;
    const tsx = readFileSync(join(dir, "hero-banner.tsx"), "utf-8");
    const css = readFileSync(join(dir, "hero-banner.block.css"), "utf-8");
    const kebab = (name: string): string =>
      name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

    const used = [...tsx.matchAll(/childProps\("([A-Za-z]+)"\)/g)].map((m) =>
      kebab(m[1] as string),
    );
    expect(used.length).toBeGreaterThan(0);

    const declared = new Set(
      [...css.matchAll(/\.BHT__HeroBanner__([a-z-]+)/g)].map((m) => m[1]),
    );
    expect([...new Set(used)].filter((n) => !declared.has(n))).toEqual([]);
  });
});
