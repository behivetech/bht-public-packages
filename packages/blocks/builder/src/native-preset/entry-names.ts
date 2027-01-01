/** An entry as tsup takes it: a list of files, or an object of output names to files. */
export type NativeEntry = readonly string[] | Readonly<Record<string, string>>;

const EXTENSION = /\.[^./]+$/;

/**
 * The output name and file of each entry: an object entry keeps its names, a list names each file by its path
 * without the extension (`src/index.mts` is `src/index`). The native bundle and its declarations both name an
 * entry through this, so `dist/index.native.js` and `dist/native/index.d.ts` cannot disagree.
 */
export const namedEntries = (
  entry: NativeEntry,
): [name: string, file: string][] =>
  Array.isArray(entry)
    ? (entry as readonly string[]).map((file) => [
        file.replace(EXTENSION, ""),
        file,
      ])
    : Object.entries(entry as Record<string, string>);
