import { MEDIA_QUERIES } from "../selectors.js";

const squash = (query: string): string =>
  query.replace(/\s+/g, "").toLowerCase();

const BY_QUERY = new Map(
  Object.entries(MEDIA_QUERIES).map(([key, query]) => [squash(query), key]),
);

/** The media key a compiled `@media` condition stands for (`(min-width: 48rem)` is `md`), or `undefined`. */
export const mediaKeyOf = (query: string): string | undefined =>
  BY_QUERY.get(squash(query));
