import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, it, expect, vi } from "vitest";
import { ImageCard } from "./image-card.js";

const ALT = "Blue hour on the porch, oil on canvas";
const TITLE = "Blue hour on the porch";

const renderCard = (props: Partial<Parameters<typeof ImageCard>[0]> = {}) =>
  render(
    <ImageCard
      media={<img src="/blue-hour.jpg" alt={ALT} />}
      title={TITLE}
      subtitle="Lena Park"
      meta="$480.00"
      {...props}
    />,
  );

// jsdom never loads images, so `complete` and `naturalWidth` are stubbed: an
// image has finished only when its src says it broke before React attached.
beforeAll(() => {
  Object.defineProperty(HTMLImageElement.prototype, "complete", {
    configurable: true,
    get(this: HTMLImageElement) {
      return this.src.endsWith("/broken.jpg");
    },
  });
  Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", {
    configurable: true,
    get: () => 0,
  });
});

describe("ImageCard", () => {
  it("renders one link named by the title when href is set", () => {
    renderCard({ href: "/art/blue-hour" });
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName(TITLE);
    expect(links[0]).toHaveAttribute("href", "/art/blue-hour");
  });

  it("renders no link without href", () => {
    renderCard();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders through linkComponent", () => {
    const Custom = ({
      href,
      className,
      children,
    }: {
      href: string;
      className?: string;
      children?: React.ReactNode;
    }) => (
      <a data-custom="yes" href={href} className={className}>
        {children}
      </a>
    );
    renderCard({ href: "/x", linkComponent: Custom });
    expect(screen.getByRole("link", { name: TITLE })).toHaveAttribute(
      "data-custom",
      "yes",
    );
  });

  it("wraps the title in the requested heading level", () => {
    renderCard({ headingLevel: 2, href: "/x" });
    const heading = screen.getByRole("heading", { level: 2, name: TITLE });
    expect(within(heading).getByRole("link")).toBeTruthy();
  });

  it("defaults the heading to level 3", () => {
    renderCard();
    expect(screen.getByRole("heading", { level: 3, name: TITLE })).toBeTruthy();
  });

  it("keeps the image's descriptive alt text", () => {
    renderCard();
    expect(screen.getByRole("img", { name: ALT })).toBeTruthy();
  });

  // jsdom applies no stylesheet, so the unit test checks the ratio's modifier;
  // the computed `aspect-ratio` is asserted in apps/docs/e2e/image-card.spec.ts.
  it.each([
    ["4/5", "aspect-4-5"],
    ["1/1", "aspect-1-1"],
    ["3/2", "aspect-3-2"],
  ] as const)("maps aspectRatio %s to its modifier", (ratio, modifier) => {
    const { container } = renderCard({ aspectRatio: ratio });
    const media = container.querySelector(
      '[class*="BHT__ImageCardMedia"]',
    ) as HTMLElement;
    expect(media.className).toContain(`BHT__ImageCardMedia--${modifier}`);
  });

  it("puts the media's image class on the element passed as media, keeping its own class", () => {
    const { container } = renderCard({
      media: <img className="own" src="/a.jpg" alt={ALT} />,
    });
    const image = container.querySelector("img") as HTMLElement;
    expect(image.className).toContain("BHT__ImageCardMedia__image");
    expect(image.className).toContain("own");
  });

  it("shows the image icon fallback in the same media box when the image fails", () => {
    const { container } = renderCard({ aspectRatio: "3/2" });
    fireEvent.error(screen.getByRole("img", { name: ALT }));
    const media = container.querySelector(
      '[class*="BHT__ImageCardMedia"]',
    ) as HTMLElement;
    expect(media.querySelector('[class*="__fallback"] svg')).toBeTruthy();
    expect(media.className).toContain("BHT__ImageCardMedia--aspect-3-2");
  });

  it("names the failed image's alt text and that it is unavailable", () => {
    renderCard();
    fireEvent.error(screen.getByRole("img", { name: ALT }));
    expect(
      screen.getByRole("img", { name: `Image unavailable: ${ALT}` }),
    ).toBeTruthy();
  });

  it("uses unavailableLabel for the fallback's name", () => {
    renderCard({ unavailableLabel: "Bild nicht verfügbar" });
    fireEvent.error(screen.getByRole("img", { name: ALT }));
    expect(
      screen.getByRole("img", { name: `Bild nicht verfügbar: ${ALT}` }),
    ).toBeTruthy();
  });

  it("shows the fallback for an image that broke before React attached", () => {
    renderCard({ media: <img src="/broken.jpg" alt={ALT} /> });
    expect(
      screen.getByRole("img", { name: `Image unavailable: ${ALT}` }),
    ).toBeTruthy();
  });

  it("clears the failure when the media changes to another image", () => {
    const { rerender } = renderCard();
    fireEvent.error(screen.getByRole("img", { name: ALT }));
    rerender(
      <ImageCard
        media={<img src="/other.jpg" alt="Another painting" />}
        title="Other"
      />,
    );
    expect(screen.getByRole("img", { name: "Another painting" })).toBeTruthy();
  });

  it("clears a wrapped image's failure only when the card is keyed", () => {
    const wrapped = (src: string) => (
      <picture>
        <img src={src} alt={ALT} />
      </picture>
    );
    const { rerender } = renderCard({ media: wrapped("/a.jpg") });
    fireEvent.error(screen.getByRole("img", { name: ALT }));
    rerender(<ImageCard media={wrapped("/b.jpg")} title={TITLE} />);
    expect(screen.queryByRole("img", { name: ALT })).toBeNull();
    rerender(<ImageCard key="b" media={wrapped("/b.jpg")} title={TITLE} />);
    expect(screen.getByRole("img", { name: ALT })).toBeTruthy();
  });

  it("keeps the title, subtitle and meta when the image fails", () => {
    renderCard();
    fireEvent.error(screen.getByRole("img", { name: ALT }));
    expect(screen.getByText("Lena Park")).toBeTruthy();
    expect(screen.getByText("$480.00")).toBeTruthy();
  });

  it("renders the meta slot, which keeps a sold piece's price", () => {
    renderCard({ meta: <span>$1,250.00</span> });
    expect(screen.getByText("$1,250.00")).toBeTruthy();
  });

  it("omits subtitle and meta when not given", () => {
    const { container } = render(
      <ImageCard media={<img src="/a.jpg" alt="A" />} title="Only" />,
    );
    expect(container.querySelector('[class*="__subtitle"]')).toBeNull();
    expect(container.querySelector('[class*="__meta"]')).toBeNull();
  });

  it("merges className onto the root", () => {
    const { container } = renderCard({ className: "extra" });
    expect(container.firstChild).toHaveClass("extra");
  });

  it("leaves a fragment given as media alone, with no console error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    renderCard({
      media: (
        <>
          <img src="/a.jpg" alt="In a fragment" />
        </>
      ),
    });
    expect(screen.getByRole("img", { name: "In a fragment" })).toBeTruthy();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
