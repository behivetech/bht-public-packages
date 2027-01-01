import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "@testing-library/react";
import { Icon } from "./icon.js";
import { iconRegistry } from "./icon-registry.js";

const pascal = (name: string) =>
  name.replace(/(^|-)([a-z0-9])/g, (_, __, char: string) => char.toUpperCase());

describe("Icon", () => {
  it("renders the glyph its name picks", () => {
    const { container } = render(<Icon name="trash" />);

    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("knows every glyph package beside it, so each one is checked below", () => {
    const icons = dirname(dirname(fileURLToPath(import.meta.url)));
    const glyphs = readdirSync(icons).filter(
      (name) =>
        !["all", "base"].includes(name) &&
        existsSync(join(icons, name, "package.json")),
    );

    expect(Object.keys(iconRegistry).sort()).toEqual(glyphs.sort());
  });
});

// Every glyph package is checked here, in one run: a glyph package has no spec of its own.
describe.each(Object.entries(iconRegistry))("the %s icon", (name, Glyph) => {
  it("is its package's named and default export, named after the package", async () => {
    const glyph = (await import(`@behivetech/icons.${name}`)) as Record<
      string,
      unknown
    >;

    expect(Glyph.displayName).toBe(`${pascal(name)}Icon`);
    expect(glyph[`${pascal(name)}Icon`]).toBe(Glyph);
    expect(glyph.default).toBe(Glyph);
  });

  it("draws its glyph and hides from assistive technology", () => {
    const svg = render(<Glyph />).container.querySelector("svg");

    expect(
      svg?.querySelector(
        "path, circle, rect, ellipse, line, polyline, polygon",
      ),
    ).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });

  it("is an image named by titleAccess", () => {
    const svg = render(<Glyph titleAccess="Named" />).container.querySelector(
      "svg",
    );

    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.querySelector("title")?.textContent).toBe("Named");
  });
});
