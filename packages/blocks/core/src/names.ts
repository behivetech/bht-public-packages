/**
 * A definition key: camelCase, starting with a lower-case letter (contract decision D21). An underscore may
 * stand before a digit, to write a `-` before it (`span_3` is `span-3`, `aspect_4_5` is `aspect-4-5`): digits
 * otherwise stay attached to the word before them, so a class name with a digit after a hyphen needs it (#580).
 */
const KEY_PATTERN = /^[a-z][a-zA-Z0-9]*(?:_[0-9][a-zA-Z0-9]*)*$/;

/** Two capitals in a row have no single kebab-case spelling (`iconURL`), so they are refused. */
const CAPITAL_RUN = /[A-Z]{2}/;

/** Whether `key` may name a child or a variant. */
export const isValidKey = (key: string): boolean =>
  KEY_PATTERN.test(key) && !CAPITAL_RUN.test(key);

/**
 * The kebab-case a key is emitted as: a `-` before each capital, which is lower-cased
 * (`iconOnly` is `icon-only`); digits stay attached to the word before them (`size2xl` is `size2xl`), unless an
 * underscore stands before them, which is a `-` (`span_3` is `span-3`).
 */
export const toKebab = (key: string): string =>
  key
    .replace(/[A-Z]/g, (capital) => `-${capital.toLowerCase()}`)
    .replaceAll("_", "-");
