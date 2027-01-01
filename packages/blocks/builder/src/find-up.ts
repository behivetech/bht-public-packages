import { dirname } from "node:path";

/**
 * The nearest folder at or above `start` that `accepts`, or `undefined` when none up to the filesystem root does.
 * The walks that look for a package's `package.json` (the block settings, the exports check) share it.
 */
export const findUp = (
  start: string,
  accepts: (dir: string) => boolean,
): string | undefined => {
  let dir = start;
  let found: string | undefined;

  for (;;) {
    if (accepts(dir)) {
      found = dir;
      break;
    }
    if (dirname(dir) === dir) {
      break;
    }
    dir = dirname(dir);
  }

  return found;
};
