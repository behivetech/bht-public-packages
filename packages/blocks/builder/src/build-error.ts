/**
 * A build failure. The message names the block file and the key it came from
 * (`button.block.ts: BHT__Button.variants.primary.padding: ...`), so a failure is found without a debugger.
 */
export class BuildError extends Error {
  readonly file: string;

  readonly path: string;

  constructor(file: string, path: string, reason: string) {
    super(`${file}: ${path}: ${reason}`);
    this.name = "BuildError";
    this.file = file;
    this.path = path;
  }
}

/** Where in a definition a problem is: the file, for the message, and the key path, built as the walk goes. */
export interface Where {
  readonly file: string;
  readonly path: string;
}

/** The location of `key` inside `where`. */
export const within = (where: Where, key: string): Where => ({
  file: where.file,
  path: `${where.path}.${key}`,
});

/** A `BuildError` at `where`. */
export const failAt = (where: Where, reason: string): BuildError =>
  new BuildError(where.file, where.path, reason);
