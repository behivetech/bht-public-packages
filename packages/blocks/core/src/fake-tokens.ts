import type { Token, TokenKind } from "./token-types.js";

/**
 * A stand-in token for tests, because the generated `tokens` object belongs to #567. A real token
 * is made only by `tokens.*` and `hook()`, so the brand is cast here and nowhere else.
 */
export const fakeToken = <K extends TokenKind>(name: string): Token<K> =>
  ({ name }) as unknown as Token<K>;
