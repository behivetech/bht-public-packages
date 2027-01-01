import { createRef } from "react";
import { render } from "@testing-library/react";
import { createIcon } from "./create-icon.js";

const TestIcon = createIcon("TestIcon", <path d="M0 0h24v24H0z" />);

const renderSvg = (props: Parameters<typeof TestIcon>[0] = {}) => {
  const { container } = render(<TestIcon {...props} />);
  return container.querySelector("svg") as SVGSVGElement;
};

describe("createIcon accessibility", () => {
  it("hides a decorative icon from assistive technology", () => {
    const svg = renderSvg();
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.hasAttribute("role")).toBe(false);
    expect(svg.querySelector("title")).toBeNull();
  });

  it("stays out of the tab order in browsers that make svg focusable", () => {
    expect(renderSvg().getAttribute("focusable")).toBe("false");
  });

  it("exposes titleAccess as an image named by a <title>", () => {
    const svg = renderSvg({ titleAccess: "Delete" });
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.hasAttribute("aria-hidden")).toBe(false);
    expect(svg.querySelector("title")?.textContent).toBe("Delete");
  });

  it("keeps the glyph next to the title", () => {
    const svg = renderSvg({ titleAccess: "Delete" });
    expect(svg.querySelector("path")).not.toBeNull();
  });

  it("exposes an icon named by aria-label as an image", () => {
    const svg = renderSvg({ "aria-label": "Delete" });
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.hasAttribute("aria-hidden")).toBe(false);
    expect(svg.getAttribute("aria-label")).toBe("Delete");
    expect(svg.querySelector("title")).toBeNull();
  });

  it("exposes an icon named by aria-labelledby as an image", () => {
    const svg = renderSvg({ "aria-labelledby": "label-id" });
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.hasAttribute("aria-hidden")).toBe(false);
  });

  it("lets a caller override aria-hidden", () => {
    const svg = renderSvg({ "aria-hidden": false });
    expect(svg.getAttribute("aria-hidden")).toBe("false");
  });
});

describe("createIcon element", () => {
  it("forwards a ref to the root svg", () => {
    const ref = createRef<SVGSVGElement>();
    const { container } = render(<TestIcon ref={ref} />);
    expect(ref.current).toBe(container.querySelector("svg"));
  });

  it("sets displayName", () => {
    expect(TestIcon.displayName).toBe("TestIcon");
  });

  it("defaults to a 24 grid and lets a caller change it", () => {
    expect(renderSvg().getAttribute("viewBox")).toBe("0 0 24 24");
    expect(renderSvg({ viewBox: "0 0 16 16" }).getAttribute("viewBox")).toBe(
      "0 0 16 16",
    );
  });

  it("keeps the BEM root class when a caller passes className", () => {
    const tokens = [...renderSvg({ className: "custom" }).classList];
    expect(tokens).toContain("custom");
    expect(tokens.some((token) => /^_?BHT__Icon(_\w+)?$/.test(token))).toBe(
      true,
    );
  });
});
