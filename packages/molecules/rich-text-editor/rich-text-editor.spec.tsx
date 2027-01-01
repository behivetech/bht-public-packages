import { render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { RichText, RichTextEditor } from "./index.js";
import { DOC, renderEditor, selectText, stubLayout } from "./spec-helpers.js";
import { normalizeLinkHref } from "./link-href.js";

beforeAll(stubLayout);

describe("RichText", () => {
  it("renders the stored html", () => {
    render(<RichText html="<h2>Hot tub</h2><p>Keep the cover on.</p>" />);
    expect(
      screen.getByRole("heading", { level: 2, name: "Hot tub" }),
    ).toBeTruthy();
    expect(screen.getByText("Keep the cover on.")).toBeTruthy();
  });

  it("merges an additional className", () => {
    const { container } = render(<RichText html="<p>x</p>" className="page" />);
    expect((container.firstChild as HTMLElement).className).toContain("page");
  });
});

describe("RichTextEditor toolbar", () => {
  it("finds every button by its accessible name", async () => {
    await renderEditor({ onInsertImage: () => "/a.png" });
    const toolbar = screen.getByRole("toolbar", { name: "Formatting" });
    for (const name of [
      "Bold",
      "Italic",
      "H2 heading",
      "H3 heading",
      "Bulleted list",
      "Numbered list",
      "Quote",
      "Link",
      "Image",
    ]) {
      expect(within(toolbar).getByRole("button", { name })).toBeTruthy();
    }
  });

  it("hides the Image button without onInsertImage", async () => {
    await renderEditor();
    expect(screen.queryByRole("button", { name: "Image" })).toBeNull();
  });

  it("hides the groups that features leaves out", async () => {
    await renderEditor({ features: ["bold", "link"] });
    expect(screen.getByRole("button", { name: "Bold" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Italic" })).toBeNull();
    expect(screen.queryByRole("button", { name: "H2 heading" })).toBeNull();
  });

  it("renders the value read-only with a disabled toolbar before TipTap mounts", () => {
    const html = renderToString(
      <RichTextEditor value={DOC} onChange={() => {}} />,
    );
    expect(html).toContain("Before you get in");
    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button[^>]*disabled/);
  });

  it("reflects the active marks at the caret", async () => {
    const { area } = await renderEditor();
    selectText(area, "bold words");
    await waitFor(() =>
      expect(
        screen
          .getByRole("button", { name: "Bold" })
          .getAttribute("aria-pressed"),
      ).toBe("true"),
    );
    expect(
      screen
        .getByRole("button", { name: "Italic" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("calls onChange with html when a format is applied", async () => {
    const { area, onChange } = await renderEditor();
    selectText(area, "Plain");
    await userEvent.click(screen.getByRole("button", { name: "Italic" }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)?.[0]).toContain("<em>Plain</em>");
  });

  it("moves between buttons with the arrow keys", async () => {
    await renderEditor();
    const bold = screen.getByRole("button", { name: "Bold" });
    bold.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Italic" }),
    );
    await userEvent.keyboard("{End}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Link" }),
    );
  });
});

describe("RichTextEditor value", () => {
  it("gives an empty string for an empty document", async () => {
    const { area, onChange } = await renderEditor({ value: "<p>x</p>" });
    selectText(area, "x");
    await userEvent.keyboard("{Backspace}");
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(""));
  });

  it("marks the editing area invalid", async () => {
    const { area } = await renderEditor({ invalid: true });
    expect(area.getAttribute("aria-invalid")).toBe("true");
  });
});

describe("RichTextEditor image", () => {
  it("inserts the image a callback resolves with", async () => {
    const onInsertImage = vi.fn().mockResolvedValue({
      src: "/media/tub.jpg",
      alt: "Hot tub at dusk",
      width: 640,
      height: 360,
    });
    const { onChange } = await renderEditor({ onInsertImage });
    await userEvent.click(screen.getByRole("button", { name: "Image" }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onInsertImage).toHaveBeenCalledTimes(1);
    const html = onChange.mock.calls.at(-1)?.[0] as string;
    expect(html).toContain('src="/media/tub.jpg"');
    expect(html).toContain('alt="Hot tub at dusk"');
    expect(html).toContain('width="640"');
  });

  it("accepts a plain address string", async () => {
    const { onChange } = await renderEditor({
      onInsertImage: () => "/media/a.png",
    });
    await userEvent.click(screen.getByRole("button", { name: "Image" }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)?.[0]).toContain('src="/media/a.png"');
  });

  it("inserts nothing when the callback resolves empty", async () => {
    const { onChange } = await renderEditor({
      onInsertImage: () => Promise.resolve(undefined),
    });
    await userEvent.click(screen.getByRole("button", { name: "Image" }));
    await waitFor(() =>
      expect(
        (screen.getByRole("button", { name: "Image" }) as HTMLButtonElement)
          .disabled,
      ).toBe(false),
    );
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("RichTextEditor link dialog", () => {
  it("prefills from a link and saves a new address", async () => {
    const { area, onChange } = await renderEditor();
    selectText(area, "Who to call");
    await userEvent.click(screen.getByRole("button", { name: "Link" }));
    const dialog = await screen.findByRole("dialog");
    const address = within(dialog).getByLabelText(/Address/);
    expect((address as HTMLInputElement).value).toBe("/guide/who-to-call");
    expect(
      within(dialog).getByRole("button", { name: "Remove link" }),
    ).toBeTruthy();
    await userEvent.clear(address);
    await userEvent.type(address, "mailto:alex@example.com");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Save link" }),
    );
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)?.[0]).toContain(
      'href="mailto:alex@example.com"',
    );
  });

  it("starts with focus in Address", async () => {
    const { area } = await renderEditor();
    selectText(area, "Plain");
    await userEvent.click(screen.getByRole("button", { name: "Link" }));
    const dialog = await screen.findByRole("dialog");
    await waitFor(() =>
      expect(document.activeElement).toBe(
        within(dialog).getByLabelText(/Address/),
      ),
    );
  });

  it("keeps the dialog open with an error for a bad address", async () => {
    const { area, onChange } = await renderEditor();
    selectText(area, "Plain");
    await userEvent.click(screen.getByRole("button", { name: "Link" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).queryByRole("button", { name: "Remove link" }),
    ).toBeNull();
    await userEvent.type(
      within(dialog).getByLabelText(/Address/),
      "javascript:alert(1)",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Save link" }),
    );
    expect(within(dialog).getByText(/Enter a web address/)).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("removes the link", async () => {
    const { area, onChange } = await renderEditor();
    selectText(area, "Who to call");
    await userEvent.click(screen.getByRole("button", { name: "Link" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Remove link" }),
    );
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)?.[0]).not.toContain("<a");
  });

  it("closes on Cancel without changing the value", async () => {
    const { area, onChange } = await renderEditor();
    selectText(area, "Plain");
    await userEvent.click(screen.getByRole("button", { name: "Link" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("normalizeLinkHref", () => {
  it.each([
    ["https://example.com/a", "https://example.com/a"],
    ["  http://example.com ", "http://example.com"],
    ["mailto:alex@example.com", "mailto:alex@example.com"],
    ["tel:+15555550100", "tel:+15555550100"],
    ["/guide/hot-tub", "/guide/hot-tub"],
  ])("accepts %s", (input, expected) => {
    expect(normalizeLinkHref(input)).toBe(expected);
  });

  it.each([
    "javascript:alert(1)",
    "data:text/html,x",
    "//evil.com",
    "hot tub",
    "",
  ])("rejects %s", (input) => {
    expect(normalizeLinkHref(input)).toBeNull();
  });
});
