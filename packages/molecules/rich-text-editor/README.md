# RichTextEditor

A TipTap rich text editor with a toolbar (bold, italic, headings 2 and 3, bulleted and numbered lists, quote, link, image, and an opt-in checklist), plus `RichText`, the renderer for the HTML it stores, with print-friendly prose styles.

## Usage

```jsx
import {
  RichText,
  RichTextEditor,
} from "@behivetech/molecules.rich-text-editor";

const [html, setHtml] = useState(
  "<h2>Before you get in</h2><p>The hot tub is on the <strong>back deck</strong>.</p><ul><li>Shower first.</li><li>Keep the cover on.</li></ul>",
);

<>
  <FormField label="About the house" htmlFor="about">
    <RichTextEditor
      id="about"
      aria-label="About the house"
      value={html}
      onChange={setHtml}
    />
  </FormField>
  <RichText html={html} />
</>;
```

The `jsx` block above runs live on the docs site. `RichText` on its own renders stored HTML for readers.

A page that only shows stored HTML imports `RichText` from `@behivetech/molecules.rich-text-editor/rich-text`. That entry has no hooks, so a server component can render it and the TipTap editor stays out of the page's JavaScript.

## Editor

Wrap `RichTextEditor` in a `FormField`. The label's `htmlFor` cannot name a contenteditable area, so also pass `aria-label` or `aria-labelledby`.

```tsx
<FormField label="About the house" htmlFor="about" error={error}>
  <RichTextEditor
    id="about"
    aria-label="About the house"
    value={html}
    onChange={setHtml}
    invalid={Boolean(error)}
    onInsertImage={openMediaPicker}
  />
</FormField>
```

- `value` and `onChange` are HTML. An empty document is `""`, not `<p></p>`, so a required check is `value === ""`.
- `onInsertImage` shows the Image button. It resolves with `{ src, alt, width?, height? }`, or a plain address string (then `alt` is empty). Resolve with nothing, or reject, to insert nothing. The button shows a loading state while it waits.
- `features` limits the toolbar (and what can be typed or pasted) to `"bold"`, `"italic"`, `"heading"`, `"bulletList"`, `"orderedList"`, `"blockquote"`, `"link"`, `"image"`.
- `labels` replaces the English toolbar and dialog text, for translation.
- Links are edited in a small dialog. An address must be `https://`, `http://`, `mailto:`, `tel:` or a site path starting with `/`.
- `enableChecklist` adds the checklist, off by default (see Checklist below).
- The editor is keyboard-first: the toolbar is one tab stop, and the arrow keys, Home and End move between its buttons.

## Checklist

```tsx
<RichTextEditor
  value={html}
  onChange={setHtml}
  aria-label="Packing list"
  enableChecklist
/>
```

With `enableChecklist` the toolbar gets a Checklist button, and a line becomes a checkbox item with the button, with Ctrl+Shift+9 (Cmd on a Mac), or by typing `[ ] ` at the start of a line. Ctrl+Enter (Cmd+Enter) ticks the item the caret is in; the checkbox is also a tab stop and a click target.

- Ticking an item moves it to the end of its checklist, below the unchecked items and the items ticked before it. Clearing it moves it back to the end of the unchecked items. Every other item keeps its place. Pass `sinkCheckedItems={false}` to keep items where they are.
- The move is a short settle (200 ms), none under reduced motion. The caret stays in the text it was in, and a polite live region says what happened ("Buy milk checked and moved to the end of the list"). The sentences are in `labels`.
- Undo reverses the tick and the move together.
- With the checklist off (the default) the toolbar, the output and the behavior are exactly as before, and a pasted checklist is not kept.
- `RichText` shows a stored checklist read-only, with the done items struck through.

## Sanitising

The editor can only produce a short list of elements, but a stored value can be anything and `RichText` inserts HTML as-is. The package exports that allowlist for the server, from `@behivetech/molecules.rich-text-editor/sanitize` (it needs the `sanitize-html` package, an optional peer):

```ts
import { sanitizeRichText } from "@behivetech/molecules.rich-text-editor/sanitize";

const safe = sanitizeRichText(html); // or sanitizeRichText(html, { checklist: true })
```

`getRichTextSanitizeOptions({ checklist })` returns the same allowlist as `sanitize-html` options, for an app that builds its own call. It is the allowlist only: just `sanitizeRichText` also runs the checklist pass that empties each item's label, names every checkbox from its item and drops a checkbox that is not part of a task item. Stored names and hidden label text survive the options alone, so use `sanitizeRichText` for checklist content. The table:

| Element                                                         | Attributes                                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `p`, `h2`, `h3`, `strong`, `em`, `ul`, `li`, `blockquote`, `br` | none                                                                      |
| `ol`                                                            | `start` (a number), `type`                                                |
| `a`                                                             | `href` (`https:`, `http:`, `mailto:`, `tel:` or a path starting with `/`) |
| `img`                                                           | `src`, `alt`, `width`, `height`                                           |

With `checklist: true` it also allows the markup the checklist stores:

| Element                | Attributes                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ul`                   | `data-type="taskList"`                                                                                                                                                    |
| `li`                   | `data-type="taskItem"`, `data-checked` (`true` or `false`)                                                                                                                |
| `input`                | only a checkbox: `type`, `checked`, `aria-label`; always written disabled. `aria-label` is kept by the options alone; `sanitizeRichText` replaces it with the item's text |
| `label`, `span`, `div` | none                                                                                                                                                                      |

Without it a checklist is cleaned down to a plain bulleted list of its text.

## Styles

`styles.css` covers both the editor and the `RichText` prose, including `@media print`. `RichText` sets no width; the page decides the measure. In print, headings stay with the text after them, list items, quotes and images are not split across pages, images are capped at 8cm tall, and each link is followed by its address.

## On React Native

Only the read-only `RichText` renders in an Expo app: under the `react-native` export condition the package exports `RichText` (and `RichTextProps`) from its main entry and from `/rich-text`, and nothing else. `RichTextEditor` is not exported there, because editing stays on the web, where TipTap runs; it will be when React Native has a real editor. To show what the web editor stored, pass the HTML to `RichText` as `html`.

`RichText` draws the stored HTML with `Text`, `View` and `Image`: paragraphs, headings 2 and 3, bold and italic, bulleted, numbered and checklist items (a checklist item is a checkbox named by its text, with its state), quotes, links and line breaks. Anything else shows as its text, and the contents of `script` and `style` are dropped; the HTML is never run, but sanitize it on save all the same (`sanitizeRichText` is server side, from `/sanitize`).

- A link is pressable and has the link role. `onLinkPress` gets every link that has an address, unchecked (the stored HTML can hold any scheme, so vet the address before you open it); without it `Linking` opens `https:`, `http:`, `mailto:` and `tel:` links, and any other address does nothing. A link inside a paragraph is part of the paragraph's text, so a screen reader reaches it through the paragraph's links, not as an item of its own.
- A checklist item is a checkbox named by its text, with its state, and disabled: a stored list is read here, not edited.
- An image shows only from an `https:` or `http:` address, named by its `alt` text. A remote image has no size until it loads, so its frame takes the aspect ratio of the stored `width` and `height` (the nearest of 1:1, 4:3, 3:2, 16:9, 3:4, 2:3 and 9:16) and is 3:2 without them.
- The reader is bounded: it keeps the first 200,000 characters of the HTML and 32 levels of nesting (an element opened deeper is left out and its content joins its parent's), so a hostile value cannot make a screen slow.
