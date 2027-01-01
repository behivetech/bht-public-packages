import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { RichText, RichTextEditor } from "./index.js";
import { renderEditor, selectText, stubLayout } from "./spec-helpers.js";

beforeAll(stubLayout);

const item = (text: string, checked = false) =>
  `<li data-type="taskItem" data-checked="${checked}"><label><input type="checkbox" disabled${checked ? " checked" : ""} aria-label="${text}"><span></span></label><div><p>${text}</p></div></li>`;

const list = (...items: [string, boolean?][]) =>
  `<ul data-type="taskList">${items.map(([text, checked]) => item(text, checked)).join("")}</ul>`;

const THREE = list(["Tent", false], ["Lanterns", false], ["Kit", false]);

/** The items of the last HTML the editor gave out, as `text:checked`. */
const readItems = (html: string): string[] =>
  Array.from(
    new DOMParser()
      .parseFromString(html, "text/html")
      .querySelectorAll('li[data-type="taskItem"]'),
  ).map((li) => `${li.textContent}:${li.getAttribute("data-checked")}`);

const lastHtml = (onChange: { mock: { calls: unknown[][] } }) =>
  onChange.mock.calls.at(-1)?.[0] as string;

describe("RichTextEditor checklist, off by default", () => {
  it("has no Checklist button and no live region", async () => {
    await renderEditor();

    expect(screen.queryByRole("button", { name: "Checklist" })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("does not keep a checklist it is given: the items are plain list text", async () => {
    const { onChange } = await renderEditor({ value: THREE });
    // Any edit makes the editor serialize what it holds.
    const area = screen.getByRole("textbox");
    await userEvent.type(area, "x");

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(lastHtml(onChange)).not.toMatch(/taskList|taskItem|checkbox/);
  });
});

describe("RichTextEditor checklist, on", () => {
  it("adds the Checklist button, pressed inside a checklist", async () => {
    await renderEditor({ value: THREE, enableChecklist: true });
    const button = screen.getByRole("button", { name: "Checklist" });

    expect(button.getAttribute("aria-keyshortcuts")).toContain("Shift+9");
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });

  it("turns a line into a checklist item with the button", async () => {
    const { area, onChange } = await renderEditor({
      value: "<p>Pack the tent</p>",
      enableChecklist: true,
    });
    selectText(area, "Pack the tent");
    await userEvent.click(screen.getByRole("button", { name: "Checklist" }));

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual(["Pack the tent:false"]),
    );
  });

  it("names each checkbox by its item's text", async () => {
    await renderEditor({ value: THREE, enableChecklist: true });

    expect(screen.getByRole("checkbox", { name: "Lanterns" })).toBeTruthy();
  });

  it("moves a checked item to the end of its checklist, below the unchecked ones", async () => {
    const { onChange } = await renderEditor({
      value: THREE,
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Tent" }));

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual([
        "Lanterns:false",
        "Kit:false",
        "Tent:true",
      ]),
    );
  });

  it("puts a second checked item below the first", async () => {
    const { onChange } = await renderEditor({
      value: THREE,
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Tent" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Lanterns" }));

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual([
        "Kit:false",
        "Tent:true",
        "Lanterns:true",
      ]),
    );
  });

  it("returns an unchecked item to the end of the unchecked items", async () => {
    const { onChange } = await renderEditor({
      value: list(["Kit", false], ["Tent", true], ["Lanterns", true]),
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Lanterns" }));

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual([
        "Kit:false",
        "Lanterns:false",
        "Tent:true",
      ]),
    );
  });

  it("keeps items where they are with sinkCheckedItems off", async () => {
    const { onChange } = await renderEditor({
      value: THREE,
      enableChecklist: true,
      sinkCheckedItems: false,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Tent" }));

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual([
        "Tent:true",
        "Lanterns:false",
        "Kit:false",
      ]),
    );
  });

  it("only moves items inside their own checklist", async () => {
    const { onChange } = await renderEditor({
      value: `${list(["A", false], ["B", false])}<p>between</p>${list(["C", false], ["D", false])}`,
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "C" }));

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual([
        "A:false",
        "B:false",
        "D:false",
        "C:true",
      ]),
    );
    expect(lastHtml(onChange)).toContain("<p>between</p>");
  });

  it("announces a move politely, naming the item", async () => {
    await renderEditor({ value: THREE, enableChecklist: true });
    await userEvent.click(screen.getByRole("checkbox", { name: "Tent" }));

    const status = screen.getByRole("status");
    await waitFor(() =>
      expect(status.textContent).toBe(
        "Tent checked and moved to the end of the list",
      ),
    );
    expect(status.getAttribute("aria-live")).toBe("polite");

    await userEvent.click(screen.getByRole("checkbox", { name: "Tent" }));
    await waitFor(() => expect(status.textContent).toBe("Tent unchecked"));
  });

  it("announces an item that returns above the checked items", async () => {
    await renderEditor({
      value: list(["Done", true], ["Todo", false]),
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Done" }));

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe(
        "Done unchecked and moved back to the unchecked items",
      ),
    );
  });

  it("announces a change that does not move the item", async () => {
    await renderEditor({
      value: list(["Only", false]),
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Only" }));

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("Only checked"),
    );
  });

  it("keeps focus in the editor after a move", async () => {
    const { area } = await renderEditor({
      value: THREE,
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Tent" }));

    await waitFor(() => expect(document.activeElement).toBe(area));
  });

  it("ticks the item the caret is in with Ctrl+Enter", async () => {
    const { area, onChange } = await renderEditor({
      value: THREE,
      enableChecklist: true,
    });
    selectText(area, "Tent");
    await userEvent.keyboard("{Control>}{Enter}{/Control}");

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual([
        "Lanterns:false",
        "Kit:false",
        "Tent:true",
      ]),
    );
  });

  it("stores a disabled, named checkbox so stored HTML reads correctly", async () => {
    const { onChange } = await renderEditor({
      value: THREE,
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Tent" }));

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(lastHtml(onChange)).toContain(
      '<input type="checkbox" disabled="disabled" aria-label="Tent" checked="checked">',
    );
  });

  it("uses the labels for names and announcements", async () => {
    await renderEditor({
      value: list(["Only", false]),
      enableChecklist: true,
      labels: { checklist: "Liste", checklistChecked: "{text} erledigt" },
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Only" }));

    expect(screen.getByRole("button", { name: "Liste" })).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("Only erledigt"),
    );
  });
});

describe("RichTextEditor checklist, undo", () => {
  it("undoes a tick and its move as one step, and announces nothing for the undo", async () => {
    const { area, onChange } = await renderEditor({
      value: THREE,
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Tent" }));
    const status = screen.getByRole("status");

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual([
        "Lanterns:false",
        "Kit:false",
        "Tent:true",
      ]),
    );
    await waitFor(() => expect(status.textContent).not.toBe(""));
    const announced = status.textContent;

    area.focus();
    await userEvent.keyboard("{Control>}z{/Control}");

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual([
        "Tent:false",
        "Lanterns:false",
        "Kit:false",
      ]),
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(status.textContent).toBe(announced);
  });
});

describe("RichTextEditor checklist, outside value changes", () => {
  it("shows a value that flips one box as it is, without moving or announcing", async () => {
    const before = list(["Tent", false], ["Lanterns", false], ["Kit", false]);
    const after = list(["Tent", true], ["Lanterns", false], ["Kit", false]);
    const onChange = vi.fn();
    const { rerender } = render(
      <RichTextEditor
        value={before}
        onChange={onChange}
        id="body"
        enableChecklist
      />,
    );
    await screen.findByRole("textbox");
    rerender(
      <RichTextEditor
        value={after}
        onChange={onChange}
        id="body"
        enableChecklist
      />,
    );

    await waitFor(() =>
      expect(
        (screen.getByRole("checkbox", { name: "Tent" }) as HTMLInputElement)
          .checked,
      ).toBe(true),
    );
    // Let any queued announcement run.
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      screen
        .getAllByRole("checkbox")
        .map((box) => box.getAttribute("aria-label")),
    ).toEqual(["Tent", "Lanterns", "Kit"]);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("keeps a cleared item above every ticked item in a list Enter left unsplit", async () => {
    const unsplit = list(
      ["Milk", false],
      ["Bread", true],
      ["Eggs", true],
      ["Tea", false],
    );
    const { onChange } = await renderEditor({
      value: unsplit,
      enableChecklist: true,
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "Bread" }));

    await waitFor(() =>
      expect(readItems(lastHtml(onChange))).toEqual([
        "Milk:false",
        "Tea:false",
        "Bread:false",
        "Eggs:true",
      ]),
    );
  });
});

describe("RichText with a checklist", () => {
  it("shows the checklist read-only with each item's state", () => {
    render(
      <RichText
        html={list(["Tent", false], ["Kit", true])}
        aria-label="Packing list"
      />,
    );
    const boxes = screen.getAllByRole("checkbox") as HTMLInputElement[];

    expect(boxes.map((box) => box.checked)).toEqual([false, true]);
    expect(boxes.every((box) => box.disabled)).toBe(true);
  });
});
