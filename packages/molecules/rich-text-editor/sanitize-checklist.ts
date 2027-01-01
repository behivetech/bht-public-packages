/** The longest name a checklist checkbox may carry. */
const MAX_NAME = 500;
/** One tag, or one run of text, of HTML `sanitize-html` has already written. */
const TOKEN = /<(\/?)([a-z][a-z0-9]*)\b[^>]*>|[^<]+/gi;
const NAME_ATTRIBUTE = / aria-label="[^"]*"/;
const DISABLED_ATTRIBUTE = 'disabled="disabled"';
/** Elements that start a new line, so the words around them are not run together in a name. */
const BLOCKS = new Set([
  "p",
  "div",
  "li",
  "ul",
  "ol",
  "blockquote",
  "br",
  "h2",
  "h3",
]);
/** A character reference cut in half by the length limit. */
const PARTIAL_REFERENCE = /&[#\w]*$/;

/** A task item being read: where its checkboxes are in the output, and its own text. */
interface Item {
  inputs: number[];
  text: string[];
}

/**
 * The accessible name a checklist item's checkbox gets: the item's own text,
 * on one line, cut to the length limit. Empty for an item with no text.
 */
const toName = (pieces: string[]): string => {
  const text = pieces.join("").replace(/\s+/g, " ").trim();

  return text.slice(0, MAX_NAME).replace(PARTIAL_REFERENCE, "").trim();
};

/** The checkbox tag with its name replaced by `name`, or with none when `name` is empty. */
const withName = (tag: string, name: string): string => {
  const bare = tag.replace(NAME_ATTRIBUTE, "");
  const attribute = ` aria-label="${name.replace(/"/g, "&quot;")}"`;

  return name === ""
    ? bare
    : bare.replace(DISABLED_ATTRIBUTE, `${DISABLED_ATTRIBUTE}${attribute}`);
};

/**
 * Makes the sanitized checklist say only what it shows. The sanitizer keeps
 * whatever a stored value put in a checkbox's `aria-label` and in the text
 * inside a task item's `label`; the stylesheet hides that label's text, so
 * stored content could carry words a screen reader reads and a search engine
 * indexes that nobody sees. This pass:
 *
 * - empties each task item's `label` down to its checkbox and one empty `span`,
 *   which is all the editor writes there;
 * - names each checkbox from its own item's text, replacing any stored name.
 *
 * It reads the output of `sanitize-html`, where text and attribute values are
 * escaped, so every `<` starts a tag.
 *
 * @param html - Sanitized HTML that may hold checklist markup.
 * @returns The same HTML with the labels emptied and the checkboxes named.
 */
export const normalizeChecklist = (html: string): string => {
  const out: string[] = [];
  const items: Item[] = [];
  const listItems: boolean[] = [];
  let labelDepth = 0;

  const closeItem = () => {
    const item = items.pop();
    const name = toName(item?.text ?? []);

    item?.inputs.forEach((index) => {
      out[index] = withName(out[index] ?? "", name);
    });
  };

  const openTags: Record<string, (tag: string) => void> = {
    li: (tag) => {
      const isTask = tag.includes('data-type="taskItem"');

      listItems.push(isTask);
      if (isTask) {
        items.push({ inputs: [], text: [] });
      }
      out.push(tag);
    },
    label: (tag) => {
      labelDepth += 1;
      if (labelDepth === 1) {
        out.push(tag);
      }
    },
    input: (tag) => {
      const item = items.at(-1);

      // A checkbox is only meaningful as the box of a task item; anywhere else
      // it would carry a stored name nobody can see, so it is dropped.
      if (item !== undefined && labelDepth <= 1) {
        item.inputs.push(out.length);
        out.push(tag);
      }
    },
  };

  const closeTags: Record<string, (tag: string) => void> = {
    li: (tag) => {
      out.push(tag);
      if (listItems.pop()) {
        closeItem();
      }
    },
    label: (tag) => {
      labelDepth = Math.max(labelDepth - 1, 0);
      if (labelDepth === 0) {
        out.push(`<span></span>${tag}`);
      }
    },
  };

  const addTag = (tag: string, isClosing: boolean, name: string) => {
    const handlers = isClosing ? closeTags : openTags;
    const fallback = (raw: string) => {
      // Inside a label only the checkbox stays: no text, no image, no link.
      if (labelDepth === 0) {
        out.push(raw);
        if (BLOCKS.has(name)) {
          items.at(-1)?.text.push(" ");
        }
      }
    };

    (handlers[name] ?? fallback)(tag);
  };

  Array.from(html.matchAll(TOKEN)).forEach(([token, slash, name]) => {
    if (name === undefined) {
      if (labelDepth === 0) {
        out.push(token);
        items.at(-1)?.text.push(token);
      }
    } else {
      addTag(token, slash === "/", name.toLowerCase());
    }
  });
  while (items.length > 0) {
    closeItem();
  }

  return out.join("");
};
