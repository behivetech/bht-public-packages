import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QR_CODE_MIN_SIZE } from "@behivetech/atoms.qr-code";
import { QrCard } from "./qr-card.js";

const CARD_URL = "https://example.com/q/K7M2QX9P";

const renderCard = (props: Partial<Parameters<typeof QrCard>[0]> = {}) =>
  render(
    <QrCard
      title="Wi-Fi and the router"
      description="Join the network first."
      url={CARD_URL}
      footer="Northwind"
      {...props}
    />,
  );

describe("QrCard", () => {
  it("renders the title as a level 3 heading by default", () => {
    renderCard();
    expect(
      screen.getByRole("heading", { level: 3, name: "Wi-Fi and the router" }),
    ).toBeTruthy();
  });

  it("moves the title to the heading level asked for", () => {
    renderCard({ headingLevel: 2 });
    expect(screen.getByRole("heading", { level: 2 })).toBeTruthy();
  });

  it("names the code image with the full url", () => {
    renderCard();
    expect(screen.getByRole("img", { name: CARD_URL })).toBeTruthy();
  });

  it("prints the url without its protocol", () => {
    renderCard();
    expect(screen.getByText("example.com/q/K7M2QX9P")).toBeTruthy();
  });

  it("shows the description and footer when given", () => {
    renderCard();
    expect(screen.getByText("Join the network first.")).toBeTruthy();
    expect(screen.getByText("Northwind")).toBeTruthy();
  });

  it("omits the description and footer when not given", () => {
    renderCard({ description: undefined, footer: undefined });
    expect(screen.queryByText("Join the network first.")).toBeNull();
    expect(screen.queryByText("Northwind")).toBeNull();
  });

  it("sizes the code in rem and defaults to 15", () => {
    renderCard();
    expect(screen.getByRole("img").getAttribute("width")).toBe("15rem");
  });

  it("passes size through to the code", () => {
    renderCard({ size: 10 });
    expect(screen.getByRole("img").getAttribute("width")).toBe("10rem");
  });

  it("shows the top name above the title only when given", () => {
    const { container, rerender } = renderCard({ topName: "Acme Rentals" });
    const top = screen.getByText("Acme Rentals");
    const title = screen.getByRole("heading");

    expect(
      top.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    rerender(<QrCard title="Wi-Fi and the router" url={CARD_URL} />);
    expect(container.querySelector('[class*="__top"]')).toBeNull();
  });

  it("draws the compact card with a smaller code and its own modifier", () => {
    const { container } = renderCard({ compact: true });

    expect(screen.getByRole("img").getAttribute("width")).toBe("13rem");
    expect((container.firstElementChild as HTMLElement).className).toContain(
      "BHT__QrCard--compact",
    );
  });

  it("lets a compact card take a code size of its own", () => {
    renderCard({ compact: true, size: 11 });
    expect(screen.getByRole("img").getAttribute("width")).toBe("11rem");
  });

  it("is not interactive", () => {
    renderCard();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("merges a custom className onto the root", () => {
    const { container } = renderCard({ className: "custom" });
    expect((container.firstElementChild as HTMLElement).className).toContain(
      "custom",
    );
  });

  it("names the invalid-value box with the label when the url is empty", () => {
    const { container } = renderCard({
      url: "",
      label: "QR code unavailable",
    });
    expect(
      screen.getByRole("img", { name: "QR code unavailable" }),
    ).toBeTruthy();
    expect(container.querySelector('[class*="__url"]')).toBeNull();
  });

  it("hides the printed address when the value is too long to encode", () => {
    const { container } = renderCard({
      url: `https://example.com/${"a".repeat(4000)}`,
      label: "QR code unavailable",
    });
    expect(container.querySelector('[class*="__url"]')).toBeNull();
    expect(
      screen.getByRole("img", { name: "QR code unavailable" }),
    ).toBeTruthy();
  });

  it("never leaves the code unnamed when url and label are empty", () => {
    renderCard({ url: "" });
    expect(
      screen.getByRole("img", { name: "Wi-Fi and the router" }),
    ).toBeTruthy();
  });

  it("prefers a label over the url for the code's name", () => {
    renderCard({ label: "Scan for the Wi-Fi steps" });
    expect(
      screen.getByRole("img", { name: "Scan for the Wi-Fi steps" }),
    ).toBeTruthy();
  });
});

// A narrow card has less room than the code's size asks for. jsdom lays nothing out, so this reads the rules the
// layout rests on from the built stylesheet: the code is never drawn below the size that scans reliably, and the card
// grows taller to hold it and the printed address.
describe("the code area of a narrow card", () => {
  const stylesheet = readFileSync(
    join(import.meta.dirname, "qr-card.block.css"),
    "utf8",
  );
  /** The declarations of the first rule written for exactly `selector`, on one line. */
  const ruleOf = (selector: string) =>
    (
      new RegExp(
        `\\n\\s*${selector.replaceAll(".", "\\.")} \\{([^}]*)\\}`,
      ).exec(stylesheet)?.[1] ?? ""
    )
      .replace(/\s+/g, " ")
      .trim();

  it("never draws the code below the size the QR code treats as reliable", () => {
    expect(ruleOf(".BHT__QrCard__qr")).toContain(
      `min-width: ${QR_CODE_MIN_SIZE}rem;`,
    );
  });

  it("draws the code at the card's width when the card is narrower than the code", () => {
    expect(ruleOf(".BHT__QrCard__qr")).toContain("max-width: 100%;");
  });

  it("does not cap the code's height, so a narrow card never squeezes it", () => {
    expect(ruleOf(".BHT__QrCard__qr")).not.toContain("max-height");
  });

  it("lets the card grow past its 2/3 ratio instead of clipping or overlapping its content", () => {
    const card = ruleOf(".BHT__QrCard");
    expect(card).toContain("aspect-ratio: 2/3;");
    expect(card).toContain("grid-template-rows: 1fr;");
    expect(ruleOf(".BHT__QrCard__content")).toContain("min-height: 100%;");
    expect(ruleOf(".BHT__QrCard__content")).not.toMatch(/(^|; )height: 100%;/);
  });
});

describe("the compact card on paper", () => {
  const stylesheet = readFileSync(
    join(import.meta.dirname, "qr-card.block.css"),
    "utf8",
  );

  it("prints at 3.5 x 5.25 in and leaves the 4 x 6 in card as it was", () => {
    expect(stylesheet).toMatch(
      /\.BHT__QrCard--compact\.BHT__QrCard \{\s*width: 3\.5in;\s*height: 5\.25in;/,
    );
    expect(stylesheet).toMatch(/width: 4in;[\s\S]*?height: 6in;/);
  });
});
