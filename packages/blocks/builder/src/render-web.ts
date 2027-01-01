import { basename } from "node:path";
import prettier from "prettier";
import { buildCommandFor } from "./build-command.js";
import { BuildError } from "./build-error.js";
import {
  aliasesOf,
  checkNames,
  hasControl,
  nativeHeader,
  primaryOf,
  type Exported,
} from "./render-native.js";
import type { WebStructure } from "@behivetech/blocks.core";

/** One block of a file as the web module writes it: the names it is exported under, its root class and its structure. */
export interface NamedWeb extends Exported {
  readonly blockName: string;
  readonly structure: WebStructure;
}

/** The `createWebBlock` call of one block; `prefix` is reserved for the module's own names, so no export name collides with them. */
const blockText = (item: NamedWeb, prefix: string): string => {
  const exported =
    primaryOf(item) === "default"
      ? "export default"
      : `export const ${primaryOf(item)}: typeof ${prefix}source =`;

  return [
    `${exported} __bhtCreateWebBlock<typeof ${prefix}source>(${JSON.stringify(item.blockName)}, {`,
    `structure: ${JSON.stringify(item.structure)},`,
    "});",
    ...aliasesOf(item),
  ].join("\n");
};

/**
 * The text of `<name>.block.web.ts`: the header, the one run-time import and, for each block, a
 * `createWebBlock` call with its structure (contract 940, section 2), formatted by Prettier with the repo's
 * configuration so `block:check` can compare bytes. Every name and string is written with `JSON.stringify`,
 * so none can end the literal or the header.
 *
 * @param file The block source (`button.block.ts`), which the module imports the block's type from.
 * @param blocks The compiled blocks, one per export of the file.
 * @param out The path of the file to write, for the Prettier configuration.
 */
export const renderWeb = async (
  file: string,
  blocks: readonly NamedWeb[],
  out: string,
): Promise<string> => {
  if (hasControl(basename(file))) {
    throw new BuildError(
      file,
      "(file)",
      "the file name has a control character",
    );
  }
  checkNames(file, blocks);
  const source = `./${basename(file).replace(/\.ts$/, "")}`;
  const prefixOf = (index: number): string => `__bht${index}_`;
  const imports = blocks.map((item, index) => {
    const prefix = prefixOf(index);
    const type =
      primaryOf(item) === "default"
        ? `${prefix}source`
        : `{ ${primaryOf(item)} as ${prefix}source }`;

    return `import type ${type} from ${JSON.stringify(source)};`;
  });
  const text = [
    nativeHeader(basename(file), buildCommandFor(file)),
    'import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";',
    ...imports,
    "",
    ...blocks.map((item, index) => blockText(item, prefixOf(index))),
    "",
  ].join("\n");

  return prettier.format(text, {
    ...(await prettier.resolveConfig(out)),
    filepath: out,
  });
};
