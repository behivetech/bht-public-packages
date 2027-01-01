import type { Editor } from "@tiptap/react";
import { BoldIcon } from "@behivetech/icons.bold";
import { ImageIcon } from "@behivetech/icons.image";
import { ItalicIcon } from "@behivetech/icons.italic";
import { LinkIcon } from "@behivetech/icons.link";
import { ListChecksIcon } from "@behivetech/icons.list-checks";
import { ListIcon } from "@behivetech/icons.list";
import { ListOrderedIcon } from "@behivetech/icons.list-ordered";
import { QuoteIcon } from "@behivetech/icons.quote";
import { type IconComponent } from "@behivetech/icons.base";
import type { RichTextEditorLabels } from "./rich-text-editor-labels.js";
import type { RichTextEditorFeature } from "./rich-text-editor-types.js";

export type { RichTextEditorFeature } from "./rich-text-editor-types.js";

/**
 * A group of controls, including the ones a prop of their own switches on
 * rather than `features` (the checklist).
 */
export type ToolbarFeature = RichTextEditorFeature | "checklist";

export const ALL_FEATURES: RichTextEditorFeature[] = [
  "bold",
  "italic",
  "heading",
  "bulletList",
  "orderedList",
  "blockquote",
  "link",
  "image",
];

export type ToolbarItemId =
  | "bold"
  | "italic"
  | "heading2"
  | "heading3"
  | "bulletList"
  | "orderedList"
  | "checklist"
  | "blockquote"
  | "link"
  | "image";

export type ToolbarGroupId = "marks" | "headings" | "blocks" | "insert";

/** What pressing a toolbar button does: toggle a format, or open something. */
export type ToolbarAction = "toggle" | "link" | "image";

export interface ToolbarItem {
  id: ToolbarItemId;
  group: ToolbarGroupId;
  feature: ToolbarFeature;
  action: ToolbarAction;
  /** Key into the labels, which is also the accessible name */
  label: keyof RichTextEditorLabels;
  /** Glyph for icon buttons */
  Icon?: IconComponent;
  /** Key of the visible text for text buttons (H2, H3) */
  textLabel?: keyof RichTextEditorLabels;
  /** Keyboard shortcut, in the `aria-keyshortcuts` format */
  shortcut?: string;
}

/** Toolbar order. Groups wrap as whole groups on narrow screens. */
export const TOOLBAR_ITEMS: ToolbarItem[] = [
  {
    id: "bold",
    group: "marks",
    feature: "bold",
    action: "toggle",
    label: "bold",
    Icon: BoldIcon,
  },
  {
    id: "italic",
    group: "marks",
    feature: "italic",
    action: "toggle",
    label: "italic",
    Icon: ItalicIcon,
  },
  {
    id: "heading2",
    group: "headings",
    feature: "heading",
    action: "toggle",
    label: "heading2",
    textLabel: "heading2Short",
  },
  {
    id: "heading3",
    group: "headings",
    feature: "heading",
    action: "toggle",
    label: "heading3",
    textLabel: "heading3Short",
  },
  {
    id: "bulletList",
    group: "blocks",
    feature: "bulletList",
    action: "toggle",
    label: "bulletList",
    Icon: ListIcon,
  },
  {
    id: "orderedList",
    group: "blocks",
    feature: "orderedList",
    action: "toggle",
    label: "orderedList",
    Icon: ListOrderedIcon,
  },
  {
    id: "checklist",
    group: "blocks",
    feature: "checklist",
    action: "toggle",
    label: "checklist",
    Icon: ListChecksIcon,
    shortcut: "Control+Shift+9 Meta+Shift+9",
  },
  {
    id: "blockquote",
    group: "blocks",
    feature: "blockquote",
    action: "toggle",
    label: "blockquote",
    Icon: QuoteIcon,
  },
  {
    id: "link",
    group: "insert",
    feature: "link",
    action: "link",
    label: "link",
    Icon: LinkIcon,
  },
  {
    id: "image",
    group: "insert",
    feature: "image",
    action: "image",
    label: "image",
    Icon: ImageIcon,
  },
];

const HEADING_LEVEL_2 = 2;
const HEADING_LEVEL_3 = 3;

/** Runs the toggle for an item against the editor, focusing it first. */
export const TOGGLE_COMMANDS: Partial<
  Record<ToolbarItemId, (editor: Editor) => void>
> = {
  bold: (editor) => editor.chain().focus().toggleBold().run(),
  italic: (editor) => editor.chain().focus().toggleItalic().run(),
  heading2: (editor) =>
    editor.chain().focus().toggleHeading({ level: HEADING_LEVEL_2 }).run(),
  heading3: (editor) =>
    editor.chain().focus().toggleHeading({ level: HEADING_LEVEL_3 }).run(),
  bulletList: (editor) => editor.chain().focus().toggleBulletList().run(),
  orderedList: (editor) => editor.chain().focus().toggleOrderedList().run(),
  checklist: (editor) => editor.chain().focus().toggleTaskList().run(),
  blockquote: (editor) => editor.chain().focus().toggleBlockquote().run(),
};

/** Reads whether the caret sits inside the format an item toggles. */
export const IS_ACTIVE: Record<ToolbarItemId, (editor: Editor) => boolean> = {
  bold: (editor) => editor.isActive("bold"),
  italic: (editor) => editor.isActive("italic"),
  heading2: (editor) => editor.isActive("heading", { level: HEADING_LEVEL_2 }),
  heading3: (editor) => editor.isActive("heading", { level: HEADING_LEVEL_3 }),
  bulletList: (editor) => editor.isActive("bulletList"),
  orderedList: (editor) => editor.isActive("orderedList"),
  checklist: (editor) => editor.isActive("taskList"),
  blockquote: (editor) => editor.isActive("blockquote"),
  link: (editor) => editor.isActive("link"),
  image: () => false,
};
