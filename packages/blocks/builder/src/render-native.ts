import { basename } from "node:path";
import prettier from "prettier";
import { buildCommandFor } from "./build-command.js";
import { BuildError } from "./build-error.js";
import type { NativeBlock, NativeEntry, PlanRule } from "./native-rules.js";

/** The line the builder puts first in the native module it writes, so nobody edits one by hand (`command` is what `buildCommandFor` says runs the build). */
export const nativeHeader = (source: string, command: string): string =>
  `// GENERATED from ${source} by @behivetech/blocks.builder. Do not edit by hand: run ${command}.`;

/** One block of a file, with the name it is exported under. */
export interface NamedNative {
  /** Every name the source file exports the block under; the first that is not `default` carries the definition. */
  readonly exportNames: readonly string[];
  readonly blockName: string;
  readonly block: NativeBlock;
}

const sheetOf = (
  entries: readonly NativeEntry[],
  pick: (entry: NativeEntry) => Readonly<Record<string, unknown>>,
): string =>
  `__bhtStyleSheet.create(${JSON.stringify(
    Object.fromEntries(entries.map((entry) => [entry.key, pick(entry)])),
  )})`;

const planOf = (rules: readonly PlanRule[]): string => JSON.stringify(rules);

/** The payload's `tokens` member: the token each color property of an entry reads, by entry key; none when no entry reads one. */
const tokensOf = (entries: readonly NativeEntry[]): string[] => {
  const tokens = Object.fromEntries(
    entries.flatMap((entry) =>
      entry.tokens ? [[entry.key, entry.tokens]] : [],
    ),
  );

  return Object.keys(tokens).length > 0
    ? [`tokens: ${JSON.stringify(tokens)},`]
    : [];
};

/** What the writers of the generated modules need of a block: the names it is exported under. */
export interface Exported {
  readonly exportNames: readonly string[];
}

const EXPORT_NAME = /^[A-Za-z_$][\w$]*$/;
/** Whether `text` has a control character, which could end the header comment's line. */
export const hasControl = (text: string): boolean =>
  [...text].some(
    (char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127,
  );

/** The name that carries a block's definition: its first export that is not `default`, else `default`. */
export const primaryOf = (item: Exported): string =>
  item.exportNames.find((name) => name !== "default") ?? "default";

/** An export name goes into generated code, so it must be `default` or a plain identifier. */
export const checkNames = (file: string, blocks: readonly Exported[]): void => {
  blocks.forEach((item) =>
    item.exportNames.forEach((name) => {
      if (
        name !== "default" &&
        (!EXPORT_NAME.test(name) || name.startsWith("__bht"))
      ) {
        throw new BuildError(
          file,
          name,
          "is not an export name the native module can reuse (a plain identifier or default)",
        );
      }
    }),
  );
};

/** The other names a block is exported under, each a re-export of the one definition. */
export const aliasesOf = (item: Exported): string[] => {
  const primary = primaryOf(item);
  const others = item.exportNames.filter((name) => name !== primary);

  return others.map((name) =>
    name === "default"
      ? `export default ${primary === "default" ? "" : primary};`
      : `export { ${primary} as ${name} };`,
  );
};

/** The declarations and the `createNativeBlock` call of one block. `prefix` is reserved for the module's own names, so no export name collides with them. */
const blockText = (item: NamedNative, prefix: string): string => {
  const { block } = item;
  const shared = block.entries.filter((entry) => !entry.perScheme);
  const scheme = block.entries.filter((entry) => entry.perScheme);
  const names = {
    shared: `${prefix}shared`,
    light: `${prefix}light`,
    dark: `${prefix}dark`,
  };
  const sheets = scheme.length
    ? `{ light: { ...${names.shared}, ...${names.light} }, dark: { ...${names.shared}, ...${names.dark} } }`
    : `{ light: ${names.shared}, dark: ${names.shared} }`;
  const exported =
    primaryOf(item) === "default"
      ? "export default"
      : `export const ${primaryOf(item)}: typeof ${prefix}source =`;

  return [
    "// Entries that read no color token are one object in both schemes.",
    `const ${names.shared} = ${sheetOf(shared, (entry) => entry.light)};`,
    ...(scheme.length
      ? [
          `const ${names.light} = ${sheetOf(scheme, (entry) => entry.light)};`,
          `const ${names.dark} = ${sheetOf(scheme, (entry) => entry.dark)};`,
        ]
      : []),
    `${exported} __bhtCreateNativeBlock<typeof ${prefix}source>(${JSON.stringify(item.blockName)}, {`,
    `structure: ${JSON.stringify(block.structure)},`,
    `sheets: ${sheets},`,
    `plan: { root: ${planOf(block.plan.root)}, children: ${JSON.stringify(
      Object.fromEntries(
        Object.entries(block.plan.children).map(([child, rules]) => [
          child,
          rules,
        ]),
      ),
    )} },`,
    ...tokensOf(block.entries),
    "});",
    ...aliasesOf(item),
  ].join("\n");
};

/**
 * The text of `<name>.block.native.ts`: the header, the imports, and for each block its StyleSheets and a
 * `createNativeBlock` call (contract 5.3), formatted by Prettier with the repo's configuration so
 * `block:check` can compare bytes.
 *
 * @param file The block source (`button.block.ts`), which the module imports the block's type from.
 * @param blocks The compiled blocks, one per export of the file.
 * @param out The path of the file to write, for the Prettier configuration.
 */
export const renderNative = async (
  file: string,
  blocks: readonly NamedNative[],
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
  // every name the module declares for itself starts with `__bht`, so no export name can collide with one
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
    'import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";',
    'import { StyleSheet as __bhtStyleSheet } from "react-native";',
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
