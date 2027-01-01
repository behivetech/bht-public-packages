import { useState } from "react";
import { FormField } from "@behivetech/forms.form-field";
import { RichText, RichTextEditor } from "./index.js";

const SAMPLE_HTML =
  '<h2>Before you get in</h2><p>The hot tub is on the back deck, past the <strong>string lights</strong>. It stays at 102°F all year.</p><ul><li>Shower first.</li><li>Keep the cover on whenever nobody is in.</li></ul><h3>Turning on the jets</h3><ol><li>Lift the cover from the house side.</li><li>Press <strong>Jets</strong> once for low, twice for high.</li></ol><blockquote><p>Please be out of the tub by 10 pm.</p></blockquote><p>Something not working? See <a href="/guide/who-to-call">Who to call</a>. <em>Never drain the tub yourself.</em></p>';

/** A controlled editor in a `FormField`. The preview below it is `RichText` on the same HTML. */
export const BasicRichTextEditor = () => {
  const [html, setHtml] = useState(SAMPLE_HTML);

  return (
    <>
      <FormField
        label="About the house"
        htmlFor="about"
        hint="Shown on the home page."
      >
        <RichTextEditor
          id="about"
          value={html}
          onChange={setHtml}
          aria-label="About the house"
        />
      </FormField>
      <RichText html={html} />
    </>
  );
};

const CHECKLIST_HTML =
  '<h2>Packing list</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox" disabled aria-label="Tent poles"><span></span></label><div><p>Tent poles</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox" disabled aria-label="Lanterns"><span></span></label><div><p>Lanterns</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox" disabled aria-label="First aid kit"><span></span></label><div><p>First aid kit</p></div></li><li data-type="taskItem" data-checked="true"><label><input type="checkbox" disabled checked aria-label="Sleeping bags"><span></span></label><div><p>Sleeping bags</p></div></li></ul>';

/**
 * `enableChecklist` adds the Checklist button (Ctrl+Shift+9) and Ctrl+Enter to
 * tick the item the caret is in. Ticking an item moves it to the end of its
 * list, below the unchecked items, with a short move that is skipped under
 * reduced motion and announced to screen readers; clearing it moves it back.
 * Pass `sinkCheckedItems={false}` to keep items where they are. The preview is
 * `RichText` on the same HTML.
 */
export const ChecklistRichTextEditor = () => {
  const [html, setHtml] = useState(CHECKLIST_HTML);

  return (
    <>
      <RichTextEditor
        value={html}
        onChange={setHtml}
        aria-label="Packing list"
        enableChecklist
      />
      <RichText html={html} />
    </>
  );
};

/** With `onInsertImage`, the toolbar shows an Image button. The picker here resolves with a stand-in image. */
export const WithImageRichTextEditor = () => {
  const [html, setHtml] = useState("<p>Add a photo with the image button.</p>");

  return (
    <RichTextEditor
      value={html}
      onChange={setHtml}
      aria-label="Page body"
      onInsertImage={async () => ({
        src: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='640' height='360'><rect width='640' height='360' fill='%23bc13fe'/></svg>",
        alt: "A purple placeholder",
        width: 640,
        height: 360,
      })}
    />
  );
};

/** `features` limits the toolbar to the formats a field needs, here a short bio. */
export const BioRichTextEditor = () => {
  const [html, setHtml] = useState("<p>Painter and potter.</p>");

  return (
    <RichTextEditor
      value={html}
      onChange={setHtml}
      aria-label="Artist bio"
      features={["bold", "italic", "link"]}
    />
  );
};

/** Invalid state for a required field that is empty; `FormField` shows the message. */
export const InvalidRichTextEditor = () => (
  <FormField label="Body" htmlFor="body" error="Add some text." required>
    <RichTextEditor
      id="body"
      value=""
      onChange={() => {}}
      aria-label="Body"
      invalid
    />
  </FormField>
);
