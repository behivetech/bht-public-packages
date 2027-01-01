import prettier from "prettier";
import type { BlockCss, Keyframes, Page, Rule } from "./rules.js";

const declarationLines = (declarations: readonly string[]): string =>
  declarations.map((declaration) => `${declaration};`).join("\n");

const ruleText = (rule: Rule): string => {
  const text = `${rule.selector} {\n${declarationLines(rule.declarations)}\n}`;

  let wrapped = text;

  if (rule.media) {
    wrapped = `@media ${rule.media} {\n${text}\n}`;
  } else if (rule.container) {
    wrapped = `@container ${rule.container} {\n${text}\n}`;
  }

  return wrapped;
};

const pageText = (page: Page): string =>
  `@page ${page.prelude} {\n${[
    declarationLines(page.declarations),
    ...page.boxes.map(
      (box) => `${box.name} {\n${declarationLines(box.declarations)}\n}`,
    ),
  ]
    .filter((part) => part !== "")
    .join("\n")}\n}`;

const keyframesText = (keyframes: Keyframes): string =>
  `@keyframes ${keyframes.name} {\n${keyframes.frames
    .map(
      (frame) => `${frame.key} {\n${declarationLines(frame.declarations)}\n}`,
    )
    .join("\n")}\n}`;

/**
 * The CSS of compiled blocks, one rule after another with a blank line between, `@page` and `@keyframes` last. With a
 * `layer`, all of it sits inside `@layer <layer> { ... }`, so unlayered CSS (a `styles` override, a
 * consumer's stylesheet) beats it whatever the specificity.
 */
export const renderBlocks = (
  blocks: readonly BlockCss[],
  layer?: string,
): string => {
  const body = [
    ...blocks.flatMap((block) => block.rules.map(ruleText)),
    ...blocks.flatMap((block) => block.pages.map(pageText)),
    ...blocks.flatMap((block) => block.keyframes.map(keyframesText)),
  ].join("\n\n");

  return layer === undefined || body === ""
    ? body
    : `@layer ${layer} {\n${body}\n}`;
};

/** The line the builder puts first in every file it writes, so nobody edits one by hand; `command` is what `buildCommandFor` says runs the build in the repo. */
export const header = (source: string, command: string): string =>
  `/* GENERATED from ${source} by @behivetech/blocks.builder. Do not edit by hand: run ${command}. */`;

/**
 * Formats CSS the way the repo does: through Prettier with the configuration found for `filepath`, so a
 * written file equals what lint-staged would leave and `block:check` can compare bytes.
 */
export const formatCss = async (
  css: string,
  filepath: string,
): Promise<string> =>
  prettier.format(css, {
    ...(await prettier.resolveConfig(filepath)),
    filepath,
  });
