import { render, screen } from "@testing-library/react";
import { Price } from "./price.js";

describe("Price", () => {
  it("formats 125000 USD in en-US with a plain decimal value", () => {
    render(<Price amountCents={125000} currency="USD" locale="en-US" />);
    const price = screen.getByText("$1,250.00");
    expect(price.tagName).toBe("DATA");
    expect(price.getAttribute("value")).toBe("1250.00");
  });

  it("renders zero as $0.00 when no locale is given", () => {
    render(<Price amountCents={0} currency="USD" />);
    expect(screen.getByText("$0.00").getAttribute("value")).toBe("0.00");
  });

  it("keeps a leading minus in the value for negative amounts", () => {
    render(<Price amountCents={-1250} currency="USD" />);
    expect(screen.getByText("-$12.50").getAttribute("value")).toBe("-12.50");
  });

  it.each([[-0], [-0.4]])(
    "renders %s cents as $0.00 with no minus",
    (cents) => {
      render(<Price amountCents={cents} currency="USD" />);
      expect(screen.getByText("$0.00").getAttribute("value")).toBe("0.00");
    },
  );

  it("keeps every cent of a large amount", () => {
    render(<Price amountCents={7_100_000_000_000_001} />);
    expect(
      screen.getByText("$71,000,000,000,000.01").getAttribute("value"),
    ).toBe("71000000000000.01");
  });

  it("renders nothing for NaN", () => {
    const { container } = render(<Price amountCents={Number.NaN} />);
    expect(container.firstChild).toBeNull();
  });

  it("formats in the given locale", () => {
    render(<Price amountCents={125000} currency="USD" locale="de-DE" />);
    expect(screen.getByText(/1\.250,00/).getAttribute("value")).toBe("1250.00");
  });

  it.each([
    ["sm", "BHT__Price--sm"],
    ["md", "BHT__Price--md"],
    ["lg", "BHT__Price--lg"],
  ] as const)("applies the %s size modifier", (size, modifier) => {
    render(<Price amountCents={100} currency="USD" size={size} />);
    expect(screen.getByText("$1.00").className).toContain(modifier);
  });

  it("defaults to the md size", () => {
    render(<Price amountCents={100} currency="USD" />);
    expect(screen.getByText("$1.00").className).toContain("BHT__Price--md");
  });

  it("applies additional className", () => {
    render(<Price amountCents={100} currency="USD" className="custom" />);
    expect(screen.getByText("$1.00").className).toContain("custom");
  });
});
