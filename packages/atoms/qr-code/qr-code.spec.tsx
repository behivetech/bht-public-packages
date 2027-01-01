import { renderToString } from "react-dom/server";
import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { QR_CODE_MIN_SIZE, QrCode } from "./qr-code.js";

const VALUE = "https://example.com/q/K7M2QX9P";
const LABEL = "example.com/q/K7M2QX9P";
const PIXELS_PER_MODULE = 6;
const RUN_PATTERN = /M(\d+) (\d+)h(\d+)v1h-\d+z/g;

/** Draws the rendered SVG's plate and dark runs into an RGBA buffer, as a browser would at 6 px per module. */
const rasterize = (markup: string) => {
  const host = document.createElement("div");
  host.innerHTML = markup;
  const svg = host.querySelector("svg") as SVGSVGElement;
  const side = Number(svg.getAttribute("viewBox")?.split(" ")[2]);
  const width = side * PIXELS_PER_MODULE;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  const path = host.querySelector("path")?.getAttribute("d") ?? "";

  for (const [, x, y, run] of path.matchAll(RUN_PATTERN)) {
    for (let py = 0; py < PIXELS_PER_MODULE; py += 1) {
      for (let px = 0; px < Number(run) * PIXELS_PER_MODULE; px += 1) {
        const offset =
          ((Number(y) * PIXELS_PER_MODULE + py) * width +
            Number(x) * PIXELS_PER_MODULE +
            px) *
          4;
        data.fill(0, offset, offset + 3);
      }
    }
  }
  return { data, width };
};

describe("QrCode", () => {
  it("decodes server-rendered output to the same value", () => {
    const { data, width } = rasterize(
      renderToString(<QrCode value={VALUE} label={LABEL} />),
    );
    expect(jsQR(data, width, width)?.data).toBe(VALUE);
  });

  it.each(["L", "M", "Q", "H"] as const)(
    "decodes at error correction %s",
    (level) => {
      const { data, width } = rasterize(
        renderToString(
          <QrCode value={VALUE} label={LABEL} errorCorrection={level} />,
        ),
      );
      expect(jsQR(data, width, width)?.data).toBe(VALUE);
    },
  );

  it("exposes an image role named by label", () => {
    render(<QrCode value={VALUE} label={LABEL} />);
    expect(screen.getByRole("img", { name: LABEL })).toBeTruthy();
  });

  it("draws one white plate before one path of black modules", () => {
    const { container } = render(<QrCode value={VALUE} label={LABEL} />);
    const [plate, modules] = Array.from(
      container.querySelector("svg")!.children,
    );
    expect(container.querySelectorAll("rect")).toHaveLength(1);
    expect(container.querySelectorAll("path")).toHaveLength(1);
    expect(plate.tagName).toBe("rect");
    expect(plate.getAttribute("fill")).toBe("white");
    expect(modules.tagName).toBe("path");
    expect(modules.getAttribute("fill")).toBe("black");
  });

  it("keeps the code inside the viewBox when the margin is negative", () => {
    const { container } = render(
      <QrCode value={VALUE} label={LABEL} margin={-2} />,
    );
    const zero = render(<QrCode value={VALUE} label={LABEL} margin={0} />);
    expect(container.querySelector("svg")?.getAttribute("viewBox")).toBe(
      zero.container.querySelector("svg")?.getAttribute("viewBox"),
    );
    expect(container.querySelector("path")?.getAttribute("d")).toBe(
      zero.container.querySelector("path")?.getAttribute("d"),
    );
  });

  it("rounds a fractional margin down for the path and the viewBox alike", () => {
    const { container } = render(
      <QrCode value={VALUE} label={LABEL} margin={2.7} />,
    );
    const two = render(<QrCode value={VALUE} label={LABEL} margin={2} />);
    expect(container.innerHTML).toBe(two.container.innerHTML);
  });

  it("sizes the svg in rem", () => {
    render(<QrCode value={VALUE} label={LABEL} size={15} />);
    const svg = screen.getByRole("img");
    expect(svg.getAttribute("width")).toBe("15rem");
    expect(svg.getAttribute("height")).toBe("15rem");
  });

  it("holds a floor of one inch", () => {
    render(<QrCode value={VALUE} label={LABEL} size={2} />);
    expect(screen.getByRole("img").getAttribute("width")).toBe(
      `${QR_CODE_MIN_SIZE}rem`,
    );
  });

  it("widens the plate by the margin on every side", () => {
    const wide = render(<QrCode value={VALUE} label={LABEL} margin={4} />);
    const narrow = render(<QrCode value={VALUE} label={LABEL} margin={0} />);
    const side = (view: typeof wide) =>
      Number(
        view.container
          .querySelector("svg")
          ?.getAttribute("viewBox")
          ?.split(" ")[2],
      );
    expect(side(wide) - side(narrow)).toBe(8);
  });

  it("keeps the name and size when the value cannot be encoded", () => {
    const { container } = render(
      <QrCode value="" label="Empty code" size={8} />,
    );
    const svg = screen.getByRole("img", { name: "Empty code" });
    expect(svg.getAttribute("width")).toBe("8rem");
    expect(container.querySelector("path")).toBeNull();
    expect(container.querySelector("rect")).toBeTruthy();
  });

  it("merges a custom className onto the root", () => {
    render(<QrCode value={VALUE} label={LABEL} className="custom" />);
    expect(screen.getByRole("img").getAttribute("class")).toContain("custom");
  });
});
