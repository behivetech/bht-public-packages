import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { resolveColumns, rowSpan } from "./masonry.js";
import {
  getDialog,
  IMAGES,
  renderGallery,
  stubImageLoading,
} from "./test-support/gallery-fixtures.js";

stubImageLoading();

/** The column count the list carries for each breakpoint, as the browser computes the custom property. */
const columnCounts = () => {
  const style = getComputedStyle(screen.getByRole("list"));

  return ["xs", "md", "lg"].map((breakpoint) =>
    style.getPropertyValue(`--gallery-cols-${breakpoint}`),
  );
};

/** The row span the tile of the image named `name` carries, as the browser computes the custom property. */
const rowSpanOf = (name: string) =>
  Number(
    getComputedStyle(
      screen.getByRole("button", { name }).closest("li") as HTMLElement,
    ).getPropertyValue("--gallery-thumbnail-span"),
  );

/** The CSS the builder wrote for a block of this package, as the package ships it. */
const stylesheet = (name: string) =>
  readFileSync(fileURLToPath(new URL(`./${name}.block.css`, import.meta.url)), {
    encoding: "utf8",
  }).replace(/\s+/g, " ");

describe("Gallery grid", () => {
  it("renders a button per image, named by its alt text", () => {
    renderGallery();
    IMAGES.forEach(({ alt }) => {
      expect(screen.getByRole("button", { name: alt })).toHaveAttribute(
        "aria-haspopup",
        "dialog",
      );
    });
  });

  it("renders nothing when there are no images", () => {
    const { container } = renderGallery({ images: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it("is one list with a button per image, in images[] order", async () => {
    renderGallery();
    expect(screen.getAllByRole("list")).toHaveLength(1);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Living room" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Kitchen" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Garden" })).toHaveFocus();
  });

  it("defaults to 2 columns, 3 from md and 4 from lg", () => {
    renderGallery();
    expect(columnCounts()).toEqual(["2", "3", "4"]);
  });

  it("takes a number of columns for every width", () => {
    renderGallery({ columns: 3 });
    expect(columnCounts()).toEqual(["3", "3", "3"]);
  });

  it("takes a breakpoint object and keeps the default for any key left out", () => {
    renderGallery({ columns: { lg: 6 } });
    expect(columnCounts()).toEqual(["2", "3", "6"]);
  });

  it("gives each tile a row span from its ratio, so tall images span more rows", () => {
    renderGallery();
    expect(rowSpanOf("Kitchen")).toBe(74);
    expect(rowSpanOf("Garden")).toBe(50);
    expect(rowSpanOf("Living room")).toBe(34);
    expect(rowSpanOf("Porch")).toBe(rowSpanOf("Living room"));
  });

  it("carries the columns and the row span as custom properties, with no class per count or span", () => {
    const { container } = renderGallery({ columns: { xs: 1, md: 5, lg: 8 } });
    const root = container.firstElementChild as HTMLElement;
    const tile = screen
      .getByRole("button", { name: "Kitchen" })
      .closest("li") as HTMLElement;

    expect(root.className).toBe("BHT__Gallery");
    expect(tile.className).toBe("BHT__GalleryThumbnail");
    expect(screen.getByRole("list").getAttribute("style")).toBe(
      "--gallery-cols-xs: 1; --gallery-cols-md: 5; --gallery-cols-lg: 8;",
    );
    expect(tile.getAttribute("style")).toBe("--gallery-thumbnail-span: 74;");
  });

  it("keeps a style the app passes on the root", () => {
    const { container } = renderGallery({ style: { marginTop: 8 } });

    expect((container.firstElementChild as HTMLElement).style.marginTop).toBe(
      "8px",
    );
  });

  it("ships a stylesheet that reads the properties the component sets", () => {
    const grid = stylesheet("gallery");

    // below 48rem, from 48rem and from 64rem: each breakpoint falls back to the one below it, then to 2
    expect(grid).toContain(
      ".BHT__Gallery__list { padding: 0; --cols: var(--gallery-cols-xs, 2);",
    );
    expect(grid).toContain(
      "@media (min-width: 48rem) { .BHT__Gallery__list { --cols: var(--gallery-cols-md, var(--gallery-cols-xs, 2)); } }",
    );
    expect(grid).toContain(
      "@media (min-width: 64rem) { .BHT__Gallery__list { --cols: var( --gallery-cols-lg, var(--gallery-cols-md, var(--gallery-cols-xs, 2)) ); } }",
    );
    expect(grid).toContain(
      "grid-template-columns: repeat(var(--cols), minmax(0, 1fr));",
    );
    expect(stylesheet("gallery-thumbnail")).toContain(
      "grid-row-end: span var(--gallery-thumbnail-span);",
    );
  });

  it("tells renderImage the sizes of the columns the tile sits in", () => {
    const renderImage = vi.fn(() => <img alt="" src="/x.jpg" />);
    renderGallery({ renderImage, columns: { xs: 1, md: 2, lg: 5 } });
    expect(renderImage).toHaveBeenCalledWith(
      IMAGES[0],
      expect.objectContaining({
        sizes: "(min-width: 64rem) 20vw, (min-width: 48rem) 50vw, 100vw",
      }),
    );
  });

  it("shows no caption under a thumbnail", () => {
    renderGallery();
    expect(screen.queryByText("Living room with the mural")).toBeNull();
  });

  it("shows a placeholder when an image fails and still opens the lightbox", async () => {
    const { container } = renderGallery();
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    expect(screen.getByText("Image unavailable")).toBeInTheDocument();
    // The visible text is part of the name, so speech input can say it (WCAG 2.5.3).
    const failed = screen.getByRole("button", {
      name: "Living room, Image unavailable",
    });

    await userEvent.click(failed);
    expect(getDialog()).toBeInTheDocument();
  });

  it("shows an image that broke before React attached as unavailable", () => {
    renderGallery({
      images: [{ src: "/broken.jpg", alt: "Gone", width: 10, height: 10 }],
    });
    expect(screen.getByText("Image unavailable")).toBeInTheDocument();
  });

  it("hands each image to renderImage with its context and sizes", async () => {
    const renderImage = vi.fn((image: { alt: string }) => (
      <img alt={image.alt} src="/x.jpg" />
    ));
    renderGallery({ renderImage });
    expect(renderImage).toHaveBeenCalledWith(
      IMAGES[0],
      expect.objectContaining({
        context: "thumbnail",
        sizes: expect.any(String),
      }),
    );

    await userEvent.click(screen.getByRole("button", { name: "Living room" }));
    expect(renderImage).toHaveBeenCalledWith(
      IMAGES[0],
      expect.objectContaining({ context: "lightbox", sizes: "100vw" }),
    );
  });

  it("puts its own class on the image renderImage returns, beside the image's own", async () => {
    renderGallery({
      renderImage: (image: { alt: string }) => (
        <img className="mine" alt={image.alt} src="/x.jpg" />
      ),
    });
    const tile = screen.getByRole("button", { name: "Living room" });

    expect([...within(tile).getByRole("img").classList].sort()).toEqual([
      "BHT__GalleryThumbnail__image",
      "mine",
    ]);

    await userEvent.click(tile);
    expect([...within(getDialog()).getByRole("img").classList].sort()).toEqual([
      "BHT__GalleryLightboxStage__bitmap",
      "mine",
    ]);
  });

  it("leaves text returned by renderImage as it is", () => {
    renderGallery({ renderImage: (image: { alt: string }) => image.alt });

    expect(
      within(screen.getByRole("button", { name: "Living room" })).getByText(
        "Living room",
      ),
    ).toBeInTheDocument();
  });
});

describe("masonry helpers", () => {
  it("resolves numbers, partial objects and bad values to a count per breakpoint", () => {
    expect(resolveColumns(5)).toEqual({ xs: 5, md: 5, lg: 5 });
    expect(resolveColumns({ md: 6 })).toEqual({ xs: 2, md: 6, lg: 4 });
    expect(resolveColumns(0).xs).toBe(1);
    expect(resolveColumns(99).lg).toBe(8);
  });

  it("spans more rows for a taller image, from 1 row to 150", () => {
    const span = (width: number, height: number) =>
      rowSpan({ src: "", alt: "", width, height });
    expect(span(100, 200)).toBeGreaterThan(span(100, 100));
    expect(span(100, 100)).toBeGreaterThan(span(200, 100));
    expect(span(1000, 1)).toBeGreaterThanOrEqual(1);
    expect(span(1, 1000)).toBe(150);
  });

  it("spans one row for an image with no ratio to read", () => {
    expect(rowSpan({ src: "", alt: "", width: 0, height: 0 })).toBe(1);
  });
});
