/**
 * Every string the editor shows or announces. Registry packages ship no i18n
 * layer, so the app passes translated text through the `labels` prop and the
 * English defaults here fill the gaps.
 */
export interface RichTextEditorLabels {
  /** Accessible name of the editing area when the app passes no `aria-label` */
  editor: string;
  /** Accessible name of the toolbar */
  toolbar: string;
  bold: string;
  italic: string;
  /** Visible text of the H2 button */
  heading2Short: string;
  /** Accessible name of the H2 button; starts with the visible text (WCAG 2.5.3) */
  heading2: string;
  /** Visible text of the H3 button */
  heading3Short: string;
  /** Accessible name of the H3 button; starts with the visible text (WCAG 2.5.3) */
  heading3: string;
  bulletList: string;
  orderedList: string;
  /** Accessible name of the Checklist button, shown when the checklist is on */
  checklist: string;
  blockquote: string;
  link: string;
  image: string;
  /** Title of the link dialog */
  linkTitle: string;
  linkText: string;
  linkAddress: string;
  linkAddressHint: string;
  linkAddressError: string;
  linkRemove: string;
  linkCancel: string;
  linkSave: string;
  /** Name of an empty checklist item, for its checkbox and the announcements */
  checklistEmptyItem: string;
  /** Announced when an item is checked and stays put; `{text}` is the item's text */
  checklistChecked: string;
  /** Announced when an item is unchecked and stays put; `{text}` is the item's text */
  checklistUnchecked: string;
  /** Announced when a checked item moves to the end of the list; `{text}` is the item's text */
  checklistMovedChecked: string;
  /** Announced when an unchecked item moves back above the checked items; `{text}` is the item's text */
  checklistMovedUnchecked: string;
}

/** English text for every label; the `labels` prop overrides single keys. */
export const DEFAULT_LABELS: RichTextEditorLabels = {
  editor: "Rich text editor",
  toolbar: "Formatting",
  bold: "Bold",
  italic: "Italic",
  heading2Short: "H2",
  heading2: "H2 heading",
  heading3Short: "H3",
  heading3: "H3 heading",
  bulletList: "Bulleted list",
  orderedList: "Numbered list",
  checklist: "Checklist",
  blockquote: "Quote",
  link: "Link",
  image: "Image",
  linkTitle: "Link",
  linkText: "Text",
  linkAddress: "Address",
  linkAddressHint:
    "A web page (https://…), an email (mailto:…) or a page on this site (/guide/…).",
  linkAddressError:
    "Enter a web address, a mailto: or tel: link, or a path that starts with /.",
  linkRemove: "Remove link",
  linkCancel: "Cancel",
  linkSave: "Save link",
  checklistEmptyItem: "Empty item",
  checklistChecked: "{text} checked",
  checklistUnchecked: "{text} unchecked",
  checklistMovedChecked: "{text} checked and moved to the end of the list",
  checklistMovedUnchecked:
    "{text} unchecked and moved back to the unchecked items",
};

/** The labels a checklist announcement reads. */
export type ChecklistLabels = Pick<
  RichTextEditorLabels,
  | "checklistEmptyItem"
  | "checklistChecked"
  | "checklistUnchecked"
  | "checklistMovedChecked"
  | "checklistMovedUnchecked"
>;

/** What a checklist change is announced as: whether the box is checked and whether the item moved. */
export interface ChecklistAnnouncement {
  checked: boolean;
  moved: boolean;
  /** The item's text; empty for an empty item */
  text: string;
}

/**
 * Builds the sentence a screen reader hears when a checklist box changes, from
 * the labels, with `{text}` replaced by the item's text.
 *
 * @param change - What happened to the item.
 * @param labels - The text to read from.
 */
export const describeChecklistChange = (
  { checked, moved, text }: ChecklistAnnouncement,
  labels: ChecklistLabels,
): string => {
  const messages: Record<string, string> = {
    "stays-checked": labels.checklistChecked,
    "stays-unchecked": labels.checklistUnchecked,
    "moves-checked": labels.checklistMovedChecked,
    "moves-unchecked": labels.checklistMovedUnchecked,
  };
  const key = `${moved ? "moves" : "stays"}-${checked ? "checked" : "unchecked"}`;

  return (messages[key] ?? "").replace(
    "{text}",
    text || labels.checklistEmptyItem,
  );
};
