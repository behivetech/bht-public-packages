import { render, screen, within } from "@testing-library/react";
import { PrintDocument } from "./print-document.js";

const SECTIONS = [
  { id: "wifi", title: "Wi-Fi", content: <p>Network details</p> },
  { id: "trash", title: "Trash", content: <p>Tuesday</p> },
  { id: "hot-tub", title: "Hot tub", content: <p>Shower first</p> },
];

const readTitle = () =>
  document.documentElement.style.getPropertyValue(
    "--print-document-running-title",
  );

describe("PrintDocument", () => {
  it("renders every section with its title as an h2 and its content", () => {
    render(<PrintDocument sections={SECTIONS} />);

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Wi-Fi", "Trash", "Hot tub"]);
    expect(screen.getByText("Shower first")).toBeTruthy();
    expect(document.getElementById("trash")?.tagName).toBe("SECTION");
  });

  it("lists every section in order in the contents, linked to its section", () => {
    render(<PrintDocument toc="Contents" sections={SECTIONS} />);

    const contents = screen.getByRole("navigation", { name: "Contents" });
    const links = within(contents).getAllByRole("link");

    expect(links.map((link) => link.textContent)).toEqual([
      "Wi-Fi",
      "Trash",
      "Hot tub",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#wifi",
      "#trash",
      "#hot-tub",
    ]);
  });

  it("has no contents page without a heading for it or without sections", () => {
    const { rerender } = render(<PrintDocument sections={SECTIONS} />);

    expect(screen.queryByRole("navigation")).toBeNull();

    rerender(<PrintDocument toc="Contents" sections={[]} />);

    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("renders the cover before the contents and the sections", () => {
    render(
      <PrintDocument
        cover={<h1>House guide</h1>}
        toc="Contents"
        sections={SECTIONS}
      />,
    );

    const cover = screen.getByRole("heading", { level: 1 });
    const contents = screen.getByRole("navigation");

    expect(
      cover.compareDocumentPosition(contents) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("hands the running title to the page margin box and removes it on unmount", () => {
    const { unmount } = render(
      <PrintDocument runningTitle={'The "Northwind"'} sections={SECTIONS} />,
    );
    expect(readTitle()).toBe('"The \\"Northwind\\""');

    unmount();

    expect(readTitle()).toBe("");
  });

  it("keeps the remaining title when documents unmount out of order", () => {
    const first = render(
      <PrintDocument runningTitle="First" sections={SECTIONS} />,
    );
    const second = render(
      <PrintDocument runningTitle="Second" sections={SECTIONS} />,
    );

    expect(readTitle()).toBe('"Second"');

    first.unmount();

    expect(readTitle()).toBe('"Second"');

    second.unmount();

    expect(readTitle()).toBe("");
  });

  it("falls back to the earlier title when the later document unmounts first", () => {
    const first = render(
      <PrintDocument runningTitle="First" sections={SECTIONS} />,
    );
    const second = render(
      <PrintDocument runningTitle="Second" sections={SECTIONS} />,
    );

    second.unmount();

    expect(readTitle()).toBe('"First"');

    first.unmount();

    expect(readTitle()).toBe("");
  });

  it("holds the last remaining title with three documents unmounted in the middle first", () => {
    const docs = ["A", "B", "C"].map((title) =>
      render(<PrintDocument runningTitle={title} sections={SECTIONS} />),
    );

    docs[1].unmount();

    expect(readTitle()).toBe('"C"');

    docs[2].unmount();

    expect(readTitle()).toBe('"A"');

    docs[0].unmount();

    expect(readTitle()).toBe("");
  });

  it("does not take the title when a document has no running title", () => {
    const first = render(
      <PrintDocument runningTitle="First" sections={SECTIONS} />,
    );
    const untitled = render(<PrintDocument sections={SECTIONS} />);

    untitled.unmount();

    expect(readTitle()).toBe('"First"');

    first.unmount();
  });

  it("keeps a document's place in the order when it is retitled", () => {
    const first = render(
      <PrintDocument runningTitle="A" sections={SECTIONS} />,
    );
    const second = render(
      <PrintDocument runningTitle="B" sections={SECTIONS} />,
    );

    first.rerender(<PrintDocument runningTitle="A2" sections={SECTIONS} />);

    expect(readTitle()).toBe('"B"');

    second.unmount();

    expect(readTitle()).toBe('"A2"');

    first.unmount();
  });

  it("gives a title to a document that had none without moving it ahead of a later one", () => {
    const first = render(<PrintDocument sections={SECTIONS} />);
    const second = render(
      <PrintDocument runningTitle="B" sections={SECTIONS} />,
    );

    first.rerender(<PrintDocument runningTitle="A" sections={SECTIONS} />);

    expect(readTitle()).toBe('"B"');

    first.unmount();
    second.unmount();
  });

  it("ignores a whitespace-only running title", () => {
    const first = render(
      <PrintDocument runningTitle="First" sections={SECTIONS} />,
    );
    const blank = render(
      <PrintDocument runningTitle="   " sections={SECTIONS} />,
    );

    expect(readTitle()).toBe('"First"');

    blank.unmount();
    first.unmount();
  });

  it("gives section headings ids that never collide with a section id", () => {
    render(
      <PrintDocument
        sections={[
          { id: "wifi", title: "A", content: null },
          { id: "wifi-title", title: "B", content: null },
        ]}
      />,
    );

    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("applies additional className", () => {
    const { container } = render(
      <PrintDocument className="custom" sections={SECTIONS} />,
    );

    expect((container.firstChild as HTMLElement).className).toContain("custom");
  });
});
