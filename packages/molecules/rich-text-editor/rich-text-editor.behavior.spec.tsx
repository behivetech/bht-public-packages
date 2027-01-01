import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import path from "node:path";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { RichTextEditor } from "./index.js";
import { renderEditor, selectText, stubLayout } from "./spec-helpers.js";

beforeAll(stubLayout);

/** Pastes HTML into the editing area the way a browser delivers it. */
const pasteHtml = (area: HTMLElement, html: string) => {
  // jsdom has no DataTransfer; ProseMirror only reads getData, types and files.
  const formats: Record<string, string> = {
    "text/html": html,
    "text/plain": "pasted",
  };
  const data = {
    types: Object.keys(formats),
    files: [],
    items: [],
    getData: (type: string) => formats[type] ?? "",
  };
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: data });
  area.dispatchEvent(event);
};

describe("RichTextEditor paste", () => {
  it("keeps only what the documented allowlist names", async () => {
    const { area, onChange } = await renderEditor({ value: "" });
    pasteHtml(
      area,
      [
        '<a href="https://ok.test" target="_blank" rel="x" class="c" title="t">ok</a>',
        '<a href=" https://pad.test ">pad</a>',
        '<a href="//evil.test">protocol</a>',
        '<a href="ftp://files.test">ftp</a>',
        '<a href="guide/relative">relative</a>',
        '<ol start="3" type="a" class="c"><li>three</li></ol>',
        '<img src="/a.png" alt="A" title="t" class="c" width="10" height="20">',
      ].join(""),
    );
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const html = onChange.mock.calls.at(-1)?.[0] as string;
    expect(html).toContain('<a href="https://ok.test">ok</a>');
    expect(html).toContain('<a href="https://pad.test">pad</a>');
    expect(html).not.toMatch(/target=|rel=|class=|title=/);
    expect(html).not.toContain("evil.test");
    expect(html).not.toContain("ftp:");
    expect(html).not.toContain("guide/relative");
    expect(html).toContain('width="10"');
    expect(html).toMatch(/<ol (start="3" type="a"|type="a" start="3")>/);
  });
});

describe("RichTextEditor focus return", () => {
  const openDialog = async (target = "Plain") => {
    const { area, onChange } = await renderEditor();
    selectText(area, target);
    const linkButton = screen.getByRole("button", { name: "Link" });
    await userEvent.click(linkButton);
    const dialog = await screen.findByRole("dialog");

    return { dialog, linkButton, onChange };
  };

  it.each(["Cancel", "Remove link", "Save link"])(
    "puts focus back on the Link button after %s",
    async (name) => {
      // Remove link is only offered inside a link, so open the dialog on one.
      const { dialog, linkButton } = await openDialog(
        name === "Remove link" ? "Who to call" : "Plain",
      );
      if (name === "Save link") {
        await userEvent.type(
          within(dialog).getByLabelText(/Address/),
          "/guide/x",
        );
      }
      await userEvent.click(within(dialog).getByRole("button", { name }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(linkButton));
    },
  );

  it("puts focus back on the Link button after Escape", async () => {
    const { linkButton } = await openDialog();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(linkButton));
  });

  it("refocuses the Image button when the picker resolves empty", async () => {
    await renderEditor({ onInsertImage: () => Promise.resolve(undefined) });
    const image = screen.getByRole("button", { name: "Image" });
    await userEvent.click(image);
    await waitFor(() => expect(document.activeElement).toBe(image));
  });
});

describe("RichTextEditor value sync", () => {
  it("replaces the content when value changes from outside", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <RichTextEditor value="<p>One</p>" onChange={onChange} id="b" />,
    );
    await screen.findByText("One");
    rerender(<RichTextEditor value="<p>Two</p>" onChange={onChange} id="b" />);
    await screen.findByText("Two");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("leaves a value TipTap would serialize differently alone on mount", async () => {
    const { area, onChange } = await renderEditor({
      value: "<ul><li>text</li></ul>",
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(area.querySelector("li")).toBeTruthy();
  });
});

describe("RichTextEditor link state", () => {
  it("exposes the Link button as pressed inside a link", async () => {
    const { area } = await renderEditor();
    selectText(area, "Who to call");
    await waitFor(() =>
      expect(
        screen
          .getByRole("button", { name: "Link" })
          .getAttribute("aria-pressed"),
      ).toBe("true"),
    );
  });
});

describe("published CommonJS entry", () => {
  const cjs = path.join(import.meta.dirname, "dist", "index.cjs");
  const run = existsSync(cjs) ? it : it.skip;

  // `__toESM(require("@tiptap/starter-kit"))` made `.default` the whole module
  // and rendering threw in any CJS consumer; named imports fix it.
  run("renders on the server through require()", () => {
    const entry = createRequire(cjs)(cjs) as {
      RichTextEditor: typeof RichTextEditor;
    };
    const html = renderToString(
      <entry.RichTextEditor value="<p>Hi</p>" onChange={() => {}} />,
    );
    expect(html).toContain("Hi");
  });
});
