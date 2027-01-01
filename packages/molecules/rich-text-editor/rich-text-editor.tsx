import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { RichText, useRichTextClassName } from "./rich-text.js";
import { RichTextEditorLinkDialog } from "./rich-text-editor-link-dialog.js";
import {
  ALL_FEATURES,
  IS_ACTIVE,
  TOGGLE_COMMANDS,
  TOOLBAR_ITEMS,
  type RichTextEditorFeature,
  type ToolbarItem,
  type ToolbarItemId,
} from "./rich-text-editor-items.js";
import {
  DEFAULT_LABELS,
  type RichTextEditorLabels,
} from "./rich-text-editor-labels.js";
import { RichTextEditorToolbar } from "./rich-text-editor-toolbar.js";
import {
  useRichTextEditorActions,
  type InsertImageResult,
} from "./use-rich-text-editor-actions.js";
import { useRichTextExtensions } from "./use-rich-text-extensions.js";
import "./rich-text-editor.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { richTextEditor } from "./rich-text-editor.block.web";

export type { RichTextEditorFeature } from "./rich-text-editor-items.js";
export type { RichTextEditorLabels } from "./rich-text-editor-labels.js";
export type {
  InsertImageResult,
  RichTextImage,
} from "./use-rich-text-editor-actions.js";

export interface RichTextEditorProps {
  /** Id of the editing area. A `FormField` label cannot name a contenteditable, so also pass `aria-labelledby` */
  id?: string;
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Current value as HTML. Sanitize it on save: the editor only produces what `RichText` lists, but a stored value can be anything */
  value: string;
  /** Called with the updated HTML on every edit; an empty document gives an empty string */
  onChange: (html: string) => void;
  /**
   * Shows the Image button and runs when it is pressed. Resolve with
   * `{ src, alt, width?, height? }`, or a plain address string (alt is then
   * empty), to insert the image at the caret; resolve with nothing, or
   * reject, to insert nothing. The button shows a loading state meanwhile.
   */
  onInsertImage?: () => InsertImageResult | Promise<InsertImageResult>;
  /** Which formats to offer. Defaults to all of them; the Image button also needs `onInsertImage` */
  features?: RichTextEditorFeature[];
  /**
   * Turns on the checklist: a Checklist button (and Ctrl+Shift+9) turns lines
   * into checkbox items, and Ctrl+Enter ticks the item the caret is in. Off by
   * default, so the toolbar, the output and the behavior are the same as
   * without it. Show the stored HTML with `RichText`, and sanitize it with
   * `sanitizeRichText(html, { checklist: true })` from the `/sanitize` entry.
   */
  enableChecklist?: boolean;
  /**
   * With the checklist on, whether ticking an item moves it to the end of its
   * list, below the unchecked items, and clearing it moves it back to the end
   * of the unchecked items (a short move, none under reduced motion, announced
   * to screen readers). Defaults to true; pass false for a checklist whose
   * items keep their place. Ignored while `enableChecklist` is off.
   */
  sinkCheckedItems?: boolean;
  /** Marks the editor as invalid: adds the `--invalid` modifier and sets `aria-invalid`. `FormField` carries the message */
  invalid?: boolean;
  /** Text overrides for the toolbar and the link dialog, for translation. Missing keys fall back to English */
  labels?: Partial<RichTextEditorLabels>;
  /** Accessible name of the editing area; defaults to `labels.editor` */
  "aria-label"?: string;
  /** Id of the element that names the editing area, for example the `FormField` label */
  "aria-labelledby"?: string;
  /** Id of the element that describes the editing area, for example the `FormField` hint */
  "aria-describedby"?: string;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof richTextEditor>;
}

interface ContentAttributesInput {
  id?: string;
  className: string;
  name: string;
  labelledBy?: string;
  describedBy?: string;
  invalid: boolean;
}

/** The attributes of the contenteditable element: a labeled, multiline textbox. */
const getContentAttributes = ({
  id,
  className,
  name,
  labelledBy,
  describedBy,
  invalid,
}: ContentAttributesInput): Record<string, string> => ({
  ...(id ? { id } : {}),
  class: className,
  role: "textbox",
  "aria-multiline": "true",
  ...(labelledBy ? { "aria-labelledby": labelledBy } : { "aria-label": name }),
  ...(describedBy ? { "aria-describedby": describedBy } : {}),
  ...(invalid ? { "aria-invalid": "true" } : {}),
});

/**
 * A TipTap-backed WYSIWYG editor: a toolbar (bold, italic, headings 2 and 3,
 * bulleted and numbered lists, quote, link, image) over a content area that
 * wears the `RichText` prose styles. Value in and out is HTML.
 *
 * `enableChecklist` adds a checklist whose ticked items sink to the end of
 * their list.
 *
 * Wrap it in `FormField`. Before TipTap mounts it shows the value read-only at
 * the same size with the toolbar disabled, so the page does not jump.
 */
export const RichTextEditor = ({
  id,
  className,
  value,
  onChange,
  onInsertImage,
  features = ALL_FEATURES,
  enableChecklist = false,
  sinkCheckedItems = true,
  invalid = false,
  labels,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  styles,
}: RichTextEditorProps) => {
  const [rootProps, childProps] = useBlock(
    richTextEditor,
    { invalid },
    { className, styles },
  );
  // The editable area carries `aria-invalid` (a textbox says it); the block declares the state, which the builder
  // requires for a variant named `invalid`, and the frame leaves the attribute to the textbox.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the rest destructure drops `aria-invalid` and keeps the type of the props
  const { "aria-invalid": frameInvalid, ...frameProps } = rootProps;
  const text = { ...DEFAULT_LABELS, ...labels };
  // `features` is usually an inline array, so its contents are the identity:
  // a new array with the same entries must not rebuild the editor.
  const featureKey = [
    ...features,
    ...(enableChecklist ? ["checklist"] : []),
  ].join();
  const [announcement, setAnnouncement] = useState("");
  const extensions = useRichTextExtensions({
    featureKey,
    enableChecklist,
    sinkCheckedItems,
    movedClass: childProps("itemMoved").className ?? "",
    labels: text,
    announce: setAnnouncement,
  });
  const contentClass = useRichTextClassName(childProps("content").className);

  const attributes = getContentAttributes({
    id,
    className: contentClass,
    name: ariaLabel ?? text.editor,
    labelledBy: ariaLabelledBy,
    describedBy: ariaDescribedBy,
    invalid,
  });
  const attributesKey = JSON.stringify(attributes);

  // The last HTML the editor and the app agreed on. Content is replaced only
  // when `value` moves away from it, so a stored value TipTap would serialize
  // differently does not reset the caret on mount or on an echoed onChange.
  const lastValue = useRef(value);

  const editor = useEditor(
    {
      extensions,
      content: value,
      immediatelyRender: false,
      editorProps: { attributes },
      onUpdate: ({ editor: updated }) => {
        const html = updated.isEmpty ? "" : updated.getHTML();
        lastValue.current = html;
        onChange(html);
      },
    },
    [extensions],
  );

  // Keep the content area's attributes current without remounting the editor.
  useEffect(() => {
    editor?.setOptions({
      editorProps: { attributes: JSON.parse(attributesKey) },
    });
  }, [editor, attributesKey]);

  // Follow a `value` that changed from outside, such as a form reset.
  useEffect(() => {
    if (editor && value !== lastValue.current) {
      lastValue.current = value;
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [value, editor]);

  const pressed = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      Object.fromEntries(
        Object.entries(IS_ACTIVE).map(([itemId, isActive]) => [
          itemId,
          current ? isActive(current) : false,
        ]),
      ) as Partial<Record<ToolbarItemId, boolean>>,
  });

  const {
    linkDraft,
    isInsertingImage,
    openLink,
    saveLink,
    removeLink,
    closeLink,
    insertImage,
  } = useRichTextEditorActions(editor, onInsertImage);

  const hasImagePicker = onInsertImage !== undefined;
  const items = useMemo(() => {
    const enabled = featureKey.split(",");

    return TOOLBAR_ITEMS.filter(
      (item) =>
        enabled.includes(item.feature) &&
        (item.id !== "image" || hasImagePicker),
    );
  }, [featureKey, hasImagePicker]);

  const handleAction = (item: ToolbarItem, button: HTMLButtonElement) => {
    const actions: Record<ToolbarItem["action"], () => void> = {
      toggle: () => editor && TOGGLE_COMMANDS[item.id]?.(editor),
      link: () => openLink(button),
      image: () => void insertImage(button),
    };

    actions[item.action]();
  };

  return (
    <div {...frameProps}>
      <RichTextEditorToolbar
        controls={id}
        items={items}
        pressed={pressed ?? {}}
        busyId={isInsertingImage ? "image" : undefined}
        disabled={!editor}
        labels={text}
        action={handleAction}
      />
      {editor ? (
        <EditorContent editor={editor} />
      ) : (
        <RichText html={value} {...childProps("content")} aria-busy="true" />
      )}
      {enableChecklist && (
        <div {...childProps("status")} role="status" aria-live="polite">
          {announcement}
        </div>
      )}
      {linkDraft && (
        <RichTextEditorLinkDialog
          initialText={linkDraft.text}
          initialHref={linkDraft.href}
          canRemove={linkDraft.canRemove}
          labels={text}
          onSave={saveLink}
          onRemove={removeLink}
          onClose={closeLink}
        />
      )}
    </div>
  );
};
