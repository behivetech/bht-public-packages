import { pathToFileURL } from "node:url";
import { register } from "tsx/esm/api";
import { BuildError } from "./build-error.js";

/** A block as `defineBlock` returns it: the root class name and the definition. */
interface RawBlock {
  readonly name: string;
  readonly definition: unknown;
}

/** A block with the name it is exported under. */
export interface LoadedBlock extends RawBlock {
  /** Every name the file exports the block under, in the module's order (`default` included). */
  readonly exportNames: readonly string[];
}

const isBlock = (value: unknown): value is RawBlock => {
  const keys =
    typeof value === "object" && value !== null ? Object.keys(value) : [];

  return (
    keys.length === 2 &&
    keys.includes("name") &&
    keys.includes("definition") &&
    typeof (value as { name: unknown }).name === "string"
  );
};

/**
 * The blocks a `*.block.ts` file exports. Every call runs the file afresh, so watch mode sees an edit.
 * Blocks come in the order of their export names (a module's exports are sorted): a file holds one block
 * unless it has a reason not to.
 *
 * @throws BuildError when the file cannot be run or exports no block.
 */
export const loadBlocks = async (file: string): Promise<LoadedBlock[]> => {
  // A new namespace each call: the module cache keys on it, so a rebuild reads the edited file. The
  // loader it registers is removed again once the file has run (on Node 26 the time per load stays flat), but
  // each load keeps a fresh copy of the block's module graph, about 90 KB of heap,.
  const scoped = register({ namespace: `${Date.now()}-${Math.random()}` });
  let exported: Record<string, unknown>;

  try {
    exported = (await scoped.import(
      pathToFileURL(file).href,
      import.meta.url,
    )) as Record<string, unknown>;
  } catch (error) {
    throw new BuildError(
      file,
      "(file)",
      `could not run the file: ${error instanceof Error ? error.message : String(error)}`,
    );
  } finally {
    await scoped.unregister();
  }
  // `export const demo`, `export default demo` and `export { demo as alias }` are one block, written once
  const found = Object.entries(exported).filter(([, value]) => isBlock(value));
  const blocks: LoadedBlock[] = [
    ...new Set(found.map(([, value]) => value as RawBlock)),
  ].map((block) => ({
    name: block.name,
    definition: block.definition,
    exportNames: found
      .filter(([, value]) => value === block)
      .map(([key]) => key),
  }));

  if (blocks.length === 0) {
    throw new BuildError(
      file,
      "(file)",
      "exports no block (export the result of defineBlock)",
    );
  }

  return blocks;
};
