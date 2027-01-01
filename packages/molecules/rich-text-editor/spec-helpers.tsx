import { vi, type Mock } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { RichTextEditor } from "./index.js";

// jsdom does no layout, and ProseMirror measures the caret to scroll it into
// view after a command. Empty rect lists are enough: nothing here asserts scroll.
export const stubLayout = () => {
  const emptyRects = () => [] as unknown as DOMRectList;
  const emptyRect = () => new DOMRect();
  Range.prototype.getClientRects = emptyRects;
  Range.prototype.getBoundingClientRect = emptyRect;
  Element.prototype.getClientRects = emptyRects;
  // A click on a checkbox makes ProseMirror ask where the point is.
  document.elementFromPoint = () => null;
};

export const DOC =
  '<h2>Before you get in</h2><p>Plain <strong>bold words</strong> and <a href="/guide/who-to-call">Who to call</a>.</p>';

/** Puts the DOM selection across a text node, as a user dragging would. */
export const selectText = (root: HTMLElement, text: string) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node && !node.textContent?.includes(text)) {
    node = walker.nextNode();
  }
  if (!node) {
    throw new Error(`No text node contains "${text}"`);
  }
  const start = node.textContent?.indexOf(text) ?? 0;
  // ProseMirror only reads the DOM selection while its view has focus.
  act(() => root.focus());
  const selection = window.getSelection();
  selection?.setBaseAndExtent(node, start, node, start + text.length);
  act(() => {
    document.dispatchEvent(new Event("selectionchange"));
  });
};

export const renderEditor = async (
  props: Partial<React.ComponentProps<typeof RichTextEditor>> = {},
): Promise<{ area: HTMLElement; onChange: Mock<(html: string) => void> }> => {
  const onChange = vi.fn();
  render(
    <RichTextEditor value={DOC} onChange={onChange} id="body" {...props} />,
  );
  const area = await screen.findByRole("textbox");

  return { area, onChange };
};
