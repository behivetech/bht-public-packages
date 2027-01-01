import sanitizeHtml, { type Attributes, type IOptions } from "sanitize-html";
import { normalizeChecklist } from "./sanitize-checklist.js";

/** Links the editor can produce: a web or mail or phone address, or a path on this site (not `//host`). */
const SAFE_HREF = /^(?:https?:|mailto:|tel:|\/(?!\/))/i;
/** Image addresses: web addresses or a path on this site. */
const SAFE_SRC = /^(?:https?:|\/(?!\/))/i;
/** A whole number, for `start`, `width` and `height`. */
const WHOLE_NUMBER = /^\d{1,6}$/;
/** The list markers an ordered list may use. */
const OL_TYPES = new Set(["1", "a", "A", "i", "I"]);
/** The longest name a checklist checkbox may carry. */
const MAX_LABEL = 500;

/** The elements the editor produces without the checklist. */
const BASE_TAGS = [
  "p",
  "h2",
  "h3",
  "strong",
  "em",
  "ul",
  "ol",
  "li",
  "blockquote",
  "br",
  "a",
  "img",
];

/** What a checklist adds: a checkbox in a label, and the text in a div. */
const CHECKLIST_TAGS = ["label", "input", "span", "div"];

export interface RichTextSanitizeOptions {
  /**
   * Allow the checklist markup `RichTextEditor` produces with `enableChecklist`:
   * a `ul` marked `taskList`, `li` items marked `taskItem` with their
   * `data-checked`, and a disabled checkbox in each. Off by default, so the
   * result is exactly what the editor without a checklist produces.
   */
  checklist?: boolean;
}

/** Keeps every attribute, in order, except those a rule rejects. */
const scrub = (
  attribs: Attributes,
  rules: Record<string, (value: string) => boolean>,
): Attributes =>
  Object.fromEntries(
    Object.entries(attribs).filter(
      ([name, value]) => !(name in rules) || rules[name]?.(value),
    ),
  );

const isOneOf = (allowed: string[]) => (value: string) =>
  allowed.includes(value);

/** The tag rules every output has: links, images and ordered lists. */
const BASE_TRANSFORMS: NonNullable<IOptions["transformTags"]> = {
  a: (tagName, attribs) => ({
    tagName,
    attribs: scrub(attribs, { href: (value) => SAFE_HREF.test(value) }),
  }),
  img: (tagName, attribs) => ({
    tagName,
    attribs: scrub(attribs, {
      src: (value) => SAFE_SRC.test(value),
      width: (value) => WHOLE_NUMBER.test(value),
      height: (value) => WHOLE_NUMBER.test(value),
    }),
  }),
  ol: (tagName, attribs) => ({
    tagName,
    attribs: scrub(attribs, {
      start: (value) => WHOLE_NUMBER.test(value),
      type: (value) => OL_TYPES.has(value),
    }),
  }),
};

/**
 * The tag rules the checklist adds. The marking attributes must carry exactly
 * the values the editor writes, and an `input` is only ever an inert checkbox:
 * its type is checkbox, it is disabled, and a stored value cannot make it
 * anything else. Any other kind of `input` becomes an empty `span`.
 */
const CHECKLIST_TRANSFORMS: NonNullable<IOptions["transformTags"]> = {
  ul: (tagName, attribs) => ({
    tagName,
    attribs: scrub(attribs, { "data-type": isOneOf(["taskList"]) }),
  }),
  li: (tagName, attribs) => ({
    tagName,
    attribs: scrub(attribs, {
      "data-type": isOneOf(["taskItem"]),
      "data-checked": isOneOf(["true", "false"]),
    }),
  }),
  input: (tagName, attribs) => {
    const isCheckbox = attribs.type === "checkbox";
    const label = attribs["aria-label"];

    return {
      tagName: isCheckbox ? tagName : "span",
      attribs: isCheckbox
        ? {
            type: "checkbox",
            disabled: "disabled",
            ...(label !== undefined && label.length <= MAX_LABEL
              ? { "aria-label": label }
              : {}),
            ...("checked" in attribs ? { checked: "checked" } : {}),
          }
        : {},
    };
  },
};

/**
 * The allowlist of what `RichTextEditor` can produce (the table under
 * "Sanitising" in its README): nothing else survives a save. Pass it to
 * `sanitize-html` yourself, or use `sanitizeRichText`.
 *
 * @param options - `checklist: true` adds the checklist markup.
 */
export const getRichTextSanitizeOptions = ({
  checklist = false,
}: RichTextSanitizeOptions = {}): IOptions => ({
  allowedTags: checklist ? [...BASE_TAGS, ...CHECKLIST_TAGS] : BASE_TAGS,
  allowedAttributes: {
    a: ["href"],
    img: ["src", "alt", "width", "height"],
    ol: ["start", "type"],
    ...(checklist
      ? {
          ul: ["data-type"],
          li: ["data-type", "data-checked"],
          input: ["type", "checked", "disabled", "aria-label"],
        }
      : {}),
  },
  allowedSchemes: ["https", "http", "mailto", "tel"],
  allowProtocolRelative: false,
  // The scheme list does not cover scheme-less values, so these tests do.
  transformTags: checklist
    ? { ...BASE_TRANSFORMS, ...CHECKLIST_TRANSFORMS }
    : BASE_TRANSFORMS,
});

/**
 * Sanitises HTML on save. `RichText` inserts HTML as-is, so this is the only
 * thing between a stored value and the page: a `<script>` and its contents,
 * event handlers, `javascript:` links and every element outside the allowlist
 * are removed. It runs on the server (it needs the `sanitize-html` package).
 *
 * With `checklist: true` the result also says only what it shows: each task
 * item's label is emptied to its checkbox, and each checkbox is named from its
 * own item's text, whatever name a stored value carried. Using the options
 * from `getRichTextSanitizeOptions` with `sanitize-html` directly skips that
 * step.
 *
 * @param html - The HTML a form sent.
 * @param options - `checklist: true` when the editor had `enableChecklist` on.
 * @returns HTML containing only what the editor produces.
 */
export const sanitizeRichText = (
  html: string,
  options?: RichTextSanitizeOptions,
): string => {
  const clean = sanitizeHtml(html, getRichTextSanitizeOptions(options));

  return options?.checklist ? normalizeChecklist(clean) : clean;
};
