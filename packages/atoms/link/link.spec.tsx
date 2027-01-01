import { render, screen } from "@testing-library/react";
import { type ComponentProps } from "react";
import { Link } from "./link.js";

describe("Link", () => {
  it.each(["inline", "standalone", "bare"] as const)(
    "carries the BHT__Link--%s class for the %s variant",
    (variant) => {
      render(
        <Link href="/notes" variant={variant}>
          Notes
        </Link>,
      );

      expect(screen.getByRole("link").classList).toContain(
        `BHT__Link--${variant}`,
      );
    },
  );

  it("carries the inline-block class only when asked", () => {
    const { rerender } = render(<Link href="/notes">Notes</Link>);

    expect(screen.getByRole("link").classList).not.toContain(
      "BHT__Link--inline-block",
    );

    rerender(
      <Link href="/notes" inlineBlock>
        Notes
      </Link>,
    );
    expect(screen.getByRole("link").classList).toContain(
      "BHT__Link--inline-block",
    );
  });

  it("renders an anchor with the href and text", () => {
    render(<Link href="/notes">Notes</Link>);
    const link = screen.getByRole("link", { name: "Notes" });
    expect(link.getAttribute("href")).toBe("/notes");
    expect(link.getAttribute("target")).toBeNull();
  });

  it("opens an external link in a new tab without leaking the opener", () => {
    render(
      <Link
        href="https://example.com"
        external
        externalLabel="(opens in a new tab)"
      >
        Acme
      </Link>,
    );
    const link = screen.getByRole("link", {
      // The hint opens with a space; jsdom, with no layout, trims it from the name.
      name: /^Acme\s?\(opens in a new tab\)$/,
    });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("renders through linkComponent for an internal link", () => {
    const Custom = (props: ComponentProps<"a">) => (
      <a {...props} data-custom="yes" />
    );
    render(
      <Link href="/notes" linkComponent={Custom}>
        Notes
      </Link>,
    );
    expect(screen.getByRole("link").getAttribute("data-custom")).toBe("yes");
  });

  it("ignores linkComponent for an external link", () => {
    const Custom = (props: ComponentProps<"a">) => (
      <a {...props} data-custom="yes" />
    );
    render(
      <Link href="https://example.com" external linkComponent={Custom}>
        Out
      </Link>,
    );
    expect(screen.getByRole("link").getAttribute("data-custom")).toBeNull();
  });

  it("applies the variant modifier and the additional className", () => {
    render(
      <Link href="/a" variant="standalone" className="custom">
        A
      </Link>,
    );
    const link = screen.getByRole("link");
    expect(link.className).toContain("standalone");
    expect(link.className).toContain("custom");
  });
});
