import type { Extensions } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { Image } from "@tiptap/extension-image";
import { Link } from "@tiptap/extension-link";
import { normalizeLinkHref } from "./link-href.js";
import {
  buildChecklistExtensions,
  type ChecklistOptions,
} from "./rich-text-editor-checklist.js";
import type { ToolbarFeature } from "./rich-text-editor-items.js";

/**
 * Only the attributes the README allowlist names are kept, so pasted HTML
 * cannot smuggle `target`, `rel`, `class` or `title` past a sanitizer that
 * trusts "the editor can only produce" them.
 */
const SafeLink = Link.extend({
  addAttributes: () => ({
    href: {
      default: null,
      // Store the address as the dialog would: trimmed.
      parseHTML: (element) => element.getAttribute("href")?.trim() ?? null,
    },
  }),
});

const SafeImage = Image.extend({
  addAttributes: () => ({
    src: { default: null },
    alt: { default: null },
    width: { default: null },
    height: { default: null },
  }),
});

const HEADING_LEVELS: (2 | 3)[] = [2, 3];

/**
 * Builds the TipTap extensions for a feature set. The set is also the output
 * allowlist: nothing outside the toolbar's formats (underline, strike, code,
 * code blocks, rules, h1 and h4 to h6) can be produced, even by a keyboard
 * shortcut or a paste, so the consuming app's sanitizer only has to allow
 * what is listed on `RichText`.
 *
 * The checklist is built only when `checklist` options come with the
 * features, so an editor that does not switch it on cannot produce, parse or
 * paste one.
 *
 * @param features - The features switched on.
 * @param checklist - The checklist's options; pass them to switch it on.
 */
export const buildExtensions = (
  features: ToolbarFeature[],
  checklist?: ChecklistOptions,
): Extensions => {
  const isOn = (feature: ToolbarFeature) => features.includes(feature);
  const extensions: Extensions = [
    StarterKit.configure({
      bold: isOn("bold") ? undefined : false,
      italic: isOn("italic") ? undefined : false,
      heading: isOn("heading") ? { levels: HEADING_LEVELS } : false,
      bulletList: isOn("bulletList") ? undefined : false,
      orderedList: isOn("orderedList") ? undefined : false,
      blockquote: isOn("blockquote") ? undefined : false,
      code: false,
      codeBlock: false,
      horizontalRule: false,
      strike: false,
      underline: false,
      // StarterKit bundles Link; the package adds its own below so the
      // options (and the dependency) are explicit.
      link: false,
    }),
  ];

  if (isOn("link")) {
    extensions.push(
      SafeLink.configure({
        openOnClick: false,
        autolink: false,
        // The dialog's rule applies to pasted and parsed links too.
        isAllowedUri: (url) => normalizeLinkHref(url) !== null,
        shouldAutoLink: (url) => normalizeLinkHref(url) !== null,
        // Site paths stay in the tab, and the stored anchor carries only href.
        HTMLAttributes: { target: null, rel: null },
      }),
    );
  }

  if (isOn("image")) {
    extensions.push(SafeImage.configure({ inline: false }));
  }

  if (checklist) {
    extensions.push(...buildChecklistExtensions(checklist));
  }

  return extensions;
};
