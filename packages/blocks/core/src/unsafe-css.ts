/** What can end a declaration, a rule or a block, open a comment or an escape: refused anywhere, inside quotes too. */
const BANNED = /[;{}\\]|\/\*|\*\/|<\//;

/** A `url(` that is not followed by a quote: an unquoted URL has its own tokenizer, so it is never written. */
const UNQUOTED_URL = /url\([ \t\n\r\f]*[^ \t\n\r\f"']/i;

const BLANKS = " \t\n\r\f";

/** A character that can be part of a name, so `xurl(` is not a `url(`. */
const NAME_CHARACTER = /[\w-]/;

/** Whether the text read so far ends with `url(` and no name character before it, read without scanning back past it. */
const endsWithUrlOpening = (read: readonly string[]): boolean =>
  read.slice(-4).join("").toLowerCase() === "url(" &&
  !NAME_CHARACTER.test(read[read.length - 5] ?? "");

/**
 * `value` with the semicolons of its quoted URLs (`url("/hero.jpg;v=2")`, `url("data:image/png;base64,…")`) replaced,
 * so the checks below see everything else: the one place a `;` may stand, since a URL can need it (a data URL's header
 * cannot be percent-encoded). It follows the quotes in one pass, so only a string that really opens right after `url(`
 * and its blanks counts (a `url('` inside another string does not), and every other banned mark inside it is still
 * refused.
 */
const maskUrlStrings = (value: string): string => {
  const read: string[] = [];
  let quote = "";
  let inUrl = false;
  let afterUrlOpening = false;

  for (const character of value) {
    if (quote !== "") {
      const closes = character === quote;

      read.push(inUrl && character === ";" ? "," : character);
      quote = closes ? "" : quote;
      inUrl = closes ? false : inUrl;
    } else if (character === '"' || character === "'") {
      quote = character;
      inUrl = afterUrlOpening;
      read.push(character);
    } else {
      read.push(character);
      afterUrlOpening =
        endsWithUrlOpening(read) ||
        (afterUrlOpening && BLANKS.includes(character));
    }
  }

  return read.join("");
};

const TAB = 9;
const LINE_BREAKS = [10, 13];
const LAST_CONTROL = 0x1f;
const DELETE = 0x7f;

/** What closes each opener. */
const CLOSER: Readonly<Record<string, string>> = { "(": ")", "[": "]" };
const CLOSERS = Object.values(CLOSER);

/** Options of `isUnsafeCss`. */
export interface UnsafeCssOptions {
  /** Whether a line break may stand between tokens, as in a `css` value written over several lines (a tab always may). */
  readonly multiline?: boolean;
}

/** Whether `character` is a control character (U+0000 to U+001F, or U+007F), a tab and a line break included. */
export const isControlCharacter = (character: string): boolean => {
  const code = character.charCodeAt(0);

  return code <= LAST_CONTROL || code === DELETE;
};

const isControl = (character: string, multiline: boolean): boolean => {
  const code = character.charCodeAt(0);
  const allowed = code === TAB || (multiline && LINE_BREAKS.includes(code));

  return !allowed && isControlCharacter(character);
};

/** Whether `value` has a control character that is not allowed. */
const hasControl = (value: string, multiline: boolean): boolean =>
  [...value].some((character) => isControl(character, multiline));

/**
 * Whether the quotes close and the parentheses and brackets outside them pair up, and no line break sits
 * inside a quote: a quote or a bracket left open swallows what follows it.
 */
const isBalanced = (value: string): boolean => {
  const open: string[] = [];
  let quote = "";
  let balanced = true;

  for (const character of value) {
    if (quote !== "") {
      balanced = balanced && !LINE_BREAKS.includes(character.charCodeAt(0));
      quote = character === quote ? "" : quote;
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character in CLOSER) {
      open.push(CLOSER[character] as string);
    } else if (CLOSERS.includes(character)) {
      balanced = balanced && open.pop() === character;
    }
  }

  return balanced && quote === "" && open.length === 0;
};

/**
 * Whether a string cannot be written into CSS as a value or a selector. It is strict on purpose and does not
 * follow the CSS tokenizer: a `;`, `{`, `}` or `\`, a comment mark (`/*`, `*` then `/`), a `<` then `/` (which closes an inlining `<style>`), a control character
 * (a line break only where `multiline` allows it, never inside a quote), a `url(` with no quote after it, an
 * open quote and a parenthesis or bracket that does not pair are refused wherever they stand, a quoted string
 * included, with one exception: a `;` inside a quoted URL (`url("/hero.jpg;v=2")`, `url("data:image/png;base64,…")`). `cssUrl` output always passes. The one check of the `web` hatch, the `css` values, the `&`
 * selectors and the `vars` of `useBlock`, in core and in the builder, so the guards cannot drift.
 */
export const isUnsafeCss = (
  value: string,
  { multiline = false }: UnsafeCssOptions = {},
): boolean => {
  const masked = maskUrlStrings(value);

  return (
    BANNED.test(masked) ||
    UNQUOTED_URL.test(masked) ||
    hasControl(masked, multiline) ||
    !isBalanced(masked)
  );
};

/** What a refused key or value has wrong, the one wording of the core and the builder. */
export const UNSAFE_CSS_REASON =
  'cannot be written into CSS: it has a ";", "{", "}" or "\\", a comment mark, a "</", a control character, an unquoted url(, or a quote, parenthesis or bracket left open (write a URL quoted, or with cssUrl; only a quoted url( may hold a ";")';
