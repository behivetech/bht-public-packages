import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type {
  InsertImageResult,
  RichTextImage,
} from "./rich-text-editor-types.js";

export type {
  InsertImageResult,
  RichTextImage,
} from "./rich-text-editor-types.js";

export interface LinkDraft {
  text: string;
  href: string;
  canRemove: boolean;
}

const SELECTED_TEXT_SEPARATOR = " ";

const toImage = (result: InsertImageResult): RichTextImage | undefined => {
  const image = typeof result === "string" ? { src: result, alt: "" } : result;

  return image?.src ? image : undefined;
};

/** Selects the image just inserted, which sits right before the caret. */
const selectImageBeforeCaret = (editor: Editor) => {
  const { $from, from } = editor.state.selection;
  const before = $from.nodeBefore;

  if (before?.type.name === "image") {
    editor.commands.setNodeSelection(from - before.nodeSize);
  }
};

/**
 * Owns the two toolbar actions that do more than toggle a format: the link
 * dialog and the image callback.
 *
 * @param editor - The mounted editor, or null before TipTap mounts.
 * @param onInsertImage - The app's picker, if the image button is shown.
 */
export const useRichTextEditorActions = (
  editor: Editor | null,
  onInsertImage?: () => InsertImageResult | Promise<InsertImageResult>,
) => {
  const [linkDraft, setLinkDraft] = useState<LinkDraft | null>(null);
  const [isInsertingImage, setIsInsertingImage] = useState(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const wasLinkOpen = useRef(false);

  // Radix returns focus only to a Dialog.Trigger, and `Modal` has none, so
  // focus is put back on the toolbar button once the dialog has unmounted.
  useEffect(() => {
    const isOpen = linkDraft !== null;
    const justClosed = wasLinkOpen.current && !isOpen;
    wasLinkOpen.current = isOpen;
    if (justClosed) {
      const frame = requestAnimationFrame(() => openerRef.current?.focus());

      return () => cancelAnimationFrame(frame);
    }

    return undefined;
  }, [linkDraft]);

  const openLink = useCallback(
    (opener?: HTMLButtonElement) => {
      openerRef.current = opener ?? null;
      if (!editor) {
        return;
      }
      const canRemove = editor.isActive("link");
      if (canRemove) {
        editor.chain().extendMarkRange("link").run();
      }
      const { from, to } = editor.state.selection;
      setLinkDraft({
        text: editor.state.doc.textBetween(from, to, SELECTED_TEXT_SEPARATOR),
        href: (editor.getAttributes("link").href as string | undefined) ?? "",
        canRemove,
      });
    },
    [editor],
  );

  const saveLink = useCallback(
    ({ text, href }: { text: string; href: string }) => {
      if (editor && linkDraft) {
        const label = text || linkDraft.text || href;
        const replacesText = label !== linkDraft.text;
        const chain = editor.chain();

        if (replacesText) {
          chain.insertContent({
            type: "text",
            text: label,
            marks: [{ type: "link", attrs: { href } }],
          });
        } else {
          chain.setLink({ href });
        }
        chain.run();
      }
      setLinkDraft(null);
    },
    [editor, linkDraft],
  );

  const removeLink = useCallback(() => {
    editor?.chain().extendMarkRange("link").unsetLink().run();
    setLinkDraft(null);
  }, [editor]);

  const closeLink = useCallback(() => setLinkDraft(null), []);

  const insertImage = useCallback(
    async (opener?: HTMLButtonElement) => {
      if (!editor || !onInsertImage) {
        return;
      }
      openerRef.current = opener ?? null;
      setIsInsertingImage(true);
      try {
        const image = toImage(await onInsertImage());
        if (image) {
          editor.chain().focus().setImage(image).run();
          selectImageBeforeCaret(editor);
        } else {
          // Nothing inserted: the pressed (now disabled) button had focus.
          requestAnimationFrame(() => openerRef.current?.focus());
        }
      } catch {
        // The app's picker reports its own failures; a rejection means "nothing inserted".
        requestAnimationFrame(() => openerRef.current?.focus());
      } finally {
        setIsInsertingImage(false);
      }
    },
    [editor, onInsertImage],
  );

  return {
    linkDraft,
    isInsertingImage,
    openLink,
    saveLink,
    removeLink,
    closeLink,
    insertImage,
  };
};
