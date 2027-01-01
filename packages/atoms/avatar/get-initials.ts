/** How many letters the initials show at most. */
const MAX_INITIALS = 2;

/**
 * The first letters of a name's first two words, upper-cased.
 *
 * @param name A person's or organization's name
 * @returns One or two letters, or an empty string for a blank name
 */
export const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_INITIALS)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
