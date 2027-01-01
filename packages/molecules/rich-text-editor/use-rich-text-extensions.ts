import { useMemo } from "react";
import type { Extensions } from "@tiptap/react";
import { buildExtensions } from "./rich-text-editor-extensions.js";
import type { ToolbarFeature } from "./rich-text-editor-items.js";
import {
  describeChecklistChange,
  type ChecklistLabels,
  type RichTextEditorLabels,
} from "./rich-text-editor-labels.js";

interface UseRichTextExtensionsOptions {
  /** The enabled features, comma separated, so a new array of the same entries is the same key */
  featureKey: string;
  enableChecklist: boolean;
  sinkCheckedItems: boolean;
  /** Class of a checklist item that just moved */
  movedClass: string;
  /** The labels of the current render */
  labels: RichTextEditorLabels;
  /** Receives the sentence to announce when a checklist box changes */
  announce: (message: string) => void;
}

/**
 * Builds the TipTap extensions for the enabled features. The checklist's
 * announcements read the five checklist label strings, so a new `labels`
 * object with the same text never rebuilds the editor.
 *
 * @param options - The features, checklist settings and labels.
 */
export const useRichTextExtensions = ({
  featureKey,
  enableChecklist,
  sinkCheckedItems,
  movedClass,
  labels,
  announce,
}: UseRichTextExtensionsOptions): Extensions => {
  const {
    checklistEmptyItem,
    checklistChecked,
    checklistUnchecked,
    checklistMovedChecked,
    checklistMovedUnchecked,
  } = labels;

  return useMemo(() => {
    const checklistLabels: ChecklistLabels = {
      checklistEmptyItem,
      checklistChecked,
      checklistUnchecked,
      checklistMovedChecked,
      checklistMovedUnchecked,
    };

    return buildExtensions(
      featureKey.split(",") as ToolbarFeature[],
      enableChecklist
        ? {
            sink: sinkCheckedItems,
            movedClass,
            onChange: (change) =>
              announce(describeChecklistChange(change, checklistLabels)),
            checkboxLabel: (itemText) => itemText || checklistEmptyItem,
          }
        : undefined,
    );
  }, [
    featureKey,
    enableChecklist,
    sinkCheckedItems,
    movedClass,
    announce,
    checklistEmptyItem,
    checklistChecked,
    checklistUnchecked,
    checklistMovedChecked,
    checklistMovedUnchecked,
  ]);
};
