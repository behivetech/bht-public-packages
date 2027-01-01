/** A piece of text in the document. */
export interface RichTextTextNode {
  type: "text";
  text: string;
}

/** An element of the document, with the attributes it was written with. */
export interface RichTextElementNode {
  type: "element";
  tag: string;
  attrs: Record<string, string>;
  children: RichTextNode[];
}

export type RichTextNode = RichTextTextNode | RichTextElementNode;

/** The longest HTML read, in characters; whatever follows is dropped. */
export const MAX_RICH_TEXT_LENGTH = 200_000;
/** The deepest nesting kept: an element opened inside this many open ones is left out, and its content joins its parent's. */
export const MAX_RICH_TEXT_DEPTH = 32;
/** The longest tag read, in characters; a `<` that does not close within it is text. */
const MAX_TAG_LENGTH = 1000;

/** Elements that never have children or a closing tag. */
const VOID_TAGS = new Set(["br", "img", "input", "hr"]);
/** Elements whose contents are code or style, never prose: they and their contents are dropped. */
const DROPPED_TAGS = new Set(["script", "style"]);
const NAME_START = /[a-zA-Z]/;
const NAME_CHAR = /[\w-]/;
const ATTRIBUTE =
  /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=`]+)))?/g;
const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};
const ENTITY = /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi;
const HEX_RADIX = 16;
const DECIMAL_RADIX = 10;
const MAX_CODE_POINT = 0x10ffff;
const FIRST_SURROGATE = 0xd800;
const LAST_SURROGATE = 0xdfff;
const REPLACEMENT = "�";
const COMMENT_START = "<!--";
const COMMENT_END = "-->";

/** The character of a numeric reference; the replacement character for a value that is not a Unicode scalar value. */
const fromCodePoint = (codePoint: number): string =>
  Number.isNaN(codePoint) ||
  codePoint <= 0 ||
  codePoint > MAX_CODE_POINT ||
  (codePoint >= FIRST_SURROGATE && codePoint <= LAST_SURROGATE)
    ? REPLACEMENT
    : String.fromCodePoint(codePoint);

/** Replaces the character references the editor writes (`&amp;`, `&#39;`, `&#x27;`) with their characters. */
const decodeEntities = (text: string): string =>
  text.replace(ENTITY, (match, name: string) => {
    let result = match;

    if (name.startsWith("#x") || name.startsWith("#X")) {
      result = fromCodePoint(parseInt(name.slice(2), HEX_RADIX));
    } else if (name.startsWith("#")) {
      result = fromCodePoint(parseInt(name.slice(1), DECIMAL_RADIX));
    } else {
      result = NAMED_ENTITIES[name.toLowerCase()] ?? match;
    }

    return result;
  });

const parseAttributes = (source: string): Record<string, string> => {
  const attrs: Record<string, string> = {};

  for (const [, name = "", quoted, single, bare] of source.matchAll(
    ATTRIBUTE,
  )) {
    attrs[name.toLowerCase()] = decodeEntities(quoted ?? single ?? bare ?? "");
  }

  return attrs;
};

/** A tag read from the text: where it ends, its name and the source of its attributes. */
interface Tag {
  end: number;
  name: string;
  closing: boolean;
  selfClosing: boolean;
  attributes: string;
}

/** The end of a tag name that starts at `from`. */
const readName = (html: string, from: number): number => {
  let at = from;

  if (NAME_START.test(html.charAt(at))) {
    at += 1;
    while (at < html.length && NAME_CHAR.test(html.charAt(at))) {
      at += 1;
    }
  }

  return at;
};

/**
 * The tag that starts at `start` (a `<`), or nothing when what follows is not one: no name, no `>` within the
 * length limit, or a `<` before the `>` outside quotes. Each position is read once and never further than the
 * limit, so the whole scan is linear in the input.
 */
const readTag = (html: string, start: number): Tag | undefined => {
  const closing = html.charAt(start + 1) === "/";
  const nameStart = start + (closing ? 2 : 1);
  const nameEnd = readName(html, nameStart);
  const limit = Math.min(html.length, start + MAX_TAG_LENGTH);
  let at = nameEnd;
  let quote = "";
  let found: Tag | undefined;

  if (nameEnd > nameStart) {
    while (at < limit && found === undefined) {
      const char = html.charAt(at);

      if (quote !== "") {
        quote = char === quote ? "" : quote;
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === "<") {
        break;
      } else if (char === ">") {
        const source = html.slice(nameEnd, at);
        const selfClosing = source.trimEnd().endsWith("/");

        found = {
          end: at + 1,
          name: html.slice(nameStart, nameEnd).toLowerCase(),
          closing,
          selfClosing,
          attributes: selfClosing ? source.trimEnd().slice(0, -1) : source,
        };
      }
      at += 1;
    }
  }

  // an end tag holds a name and whitespace only
  return found?.closing && found.attributes.trim() !== "" ? undefined : found;
};

/**
 * Reads the HTML `RichTextEditor` stores (paragraphs, headings 2 and 3, bold, italic, lists, the checklist,
 * quotes, links, images and line breaks) into a tree a native renderer can walk. It is a reader for that
 * markup, not a general HTML parser: comments are skipped (an unterminated one to the end), an unknown element
 * keeps its children, the contents of `script` and `style` are dropped, an end tag with no open element is
 * ignored, and a `<` that does not start a tag is text.
 *
 * It reads in one pass and keeps the tree small and shallow: input past `MAX_RICH_TEXT_LENGTH` characters is
 * dropped, and an element opened inside `MAX_RICH_TEXT_DEPTH` open ones is left out (its content joins its
 * parent's), so no renderer recurses deeper than that.
 *
 * @param html - The stored HTML.
 * @returns The top-level nodes of the document.
 */
export const parseRichText = (input: string): RichTextNode[] => {
  const html = input.slice(0, MAX_RICH_TEXT_LENGTH);
  const root: RichTextElementNode = {
    type: "element",
    tag: "#root",
    attrs: {},
    children: [],
  };
  const stack: RichTextElementNode[] = [root];
  // how many open elements of each name are on the stack, and how many were left out for depth
  const open = new Map<string, number>();
  const skipped = new Map<string, number>();
  let dropping = 0;
  let cursor = 0;
  let at = 0;

  const top = () => stack[stack.length - 1] ?? root;
  const count = (map: Map<string, number>, tag: string, change: number) =>
    map.set(tag, (map.get(tag) ?? 0) + change);
  const addText = (end: number) => {
    const text = html.slice(cursor, end);

    if (text !== "" && dropping === 0) {
      top().children.push({ type: "text", text: decodeEntities(text) });
    }
  };
  const close = (tag: string) => {
    if (DROPPED_TAGS.has(tag)) {
      dropping = Math.max(0, dropping - 1);
    } else if (dropping > 0) {
      // inside `script` or `style`: markup is not markup
    } else if ((skipped.get(tag) ?? 0) > 0) {
      count(skipped, tag, -1);
    } else if ((open.get(tag) ?? 0) > 0) {
      // every element is pushed once and popped once, so the pops add up to the input's size
      for (let node = stack.pop(); node; node = stack.pop()) {
        count(open, node.tag, -1);
        if (node.tag === tag) {
          break;
        }
      }
    }
  };
  const openTag = (tag: Tag) => {
    if (DROPPED_TAGS.has(tag.name)) {
      dropping += 1;
    } else if (dropping === 0) {
      const node: RichTextElementNode = {
        type: "element",
        tag: tag.name,
        attrs: parseAttributes(tag.attributes),
        children: [],
      };
      const isLeaf = VOID_TAGS.has(tag.name) || tag.selfClosing;

      if (isLeaf) {
        top().children.push(node);
      } else if (stack.length > MAX_RICH_TEXT_DEPTH) {
        count(skipped, tag.name, 1);
      } else {
        top().children.push(node);
        stack.push(node);
        count(open, tag.name, 1);
      }
    }
  };

  while (at < html.length) {
    const next = html.indexOf("<", at);

    if (next === -1) {
      break;
    }
    at = next + 1;

    if (html.startsWith(COMMENT_START, next)) {
      const end = html.indexOf(COMMENT_END, next + COMMENT_START.length);

      addText(next);
      // an unterminated comment runs to the end of the input
      at = end === -1 ? html.length : end + COMMENT_END.length;
      cursor = at;
    } else {
      const tag = readTag(html, next);

      if (tag) {
        addText(next);
        if (tag.closing) {
          close(tag.name);
        } else {
          openTag(tag);
        }
        at = tag.end;
        cursor = at;
      }
    }
  }
  addText(html.length);

  return root.children;
};
