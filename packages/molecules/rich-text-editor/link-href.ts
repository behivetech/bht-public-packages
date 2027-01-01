/** Matches an absolute web address, an email or a phone link. */
const ABSOLUTE_HREF = /^(https?:\/\/\S+|mailto:\S+|tel:\S+)$/i;

/** Matches a path on the current site: a single leading slash, never `//host`. */
const SITE_PATH_HREF = /^\/(?!\/)\S*$/;

const HREF_PATTERNS = [ABSOLUTE_HREF, SITE_PATH_HREF];

/**
 * Trims a link address and checks it against what the editor may produce:
 * `https://`, `http://`, `mailto:`, `tel:` or a site path starting with `/`.
 * Anything else (`javascript:`, `data:`, a bare word) is rejected so the
 * stored HTML never carries a scheme the consuming app has to filter out.
 *
 * @param raw - The address as typed.
 * @returns The trimmed address, or `null` when it is not allowed.
 */
export const normalizeLinkHref = (raw: string): string | null => {
  const href = raw.trim();
  const isAllowed = HREF_PATTERNS.some((pattern) => pattern.test(href));

  return isAllowed ? href : null;
};
