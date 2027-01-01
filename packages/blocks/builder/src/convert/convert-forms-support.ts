import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  blockConventions,
  built,
  compiled,
  convertFiles,
  differences,
} from "./test-support.js";

/** The line of the first line of `text` that holds `needle`, counted from 1. */
export const lineOf = (text: string, needle: string): number =>
  text.split("\n").findIndex((line) => line.includes(needle)) + 1;

/**
 * Converts `.F { display: flex; <body> }` in `folder` and builds the block: the stylesheet, the conversion, the
 * CSS built from the block, the notes of what was left, a comparison of the two CSS and the selector keys found.
 */
export const makeRun =
  (folder: string) => async (name: string, body: string) => {
    const scss = `.F {\n  display: flex;\n${body}}\n`;
    const result = await convertFiles(
      folder,
      { [`${name}.module.scss`]: scss },
      name,
    );

    writeFileSync(result.blockPath, result.blockText);

    const css = await built(result.blockPath);

    return {
      scss,
      result,
      css,
      left: result.notes.filter((note) => note.level === "left"),
      /** Where the CSS of the block differs from the stylesheet's, given the selectors the stylesheet kept. */
      differs: (kept: readonly string[] = []) =>
        differences(compiled(join(folder, `${name}.module.scss`)), css, kept),
      selectorKeys: blockConventions({
        [`${name}.block.ts`]: result.blockText,
      }).filter((problem) => problem.rule === "selector-key"),
    };
  };
