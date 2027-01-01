import type { Declaration } from "./declaration.js";
import type { Kept } from "./losses.js";
import type { SourceRule, Stylesheet } from "./read-stylesheet.js";

const QUOTED_OR_SPACE = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\s+/g;

/** A value with each run of whitespace folded to one space, except inside a quoted string, where it is the text. */
const foldSpace = (value: string): string =>
  value.replace(QUOTED_OR_SPACE, (match, quoted: string | undefined) =>
    quoted === undefined ? " " : match,
  );

/** A rule's declarations, property to value, with the whitespace of the compiled CSS folded outside quoted strings. */
export const propsOf = (
  declarations: readonly Declaration[],
): Map<string, string> =>
  new Map(declarations.map((d) => [d.prop, foldSpace(d.value)]));

/**
 * One selector of a rule that stays in the stylesheet, as the loss check reads it.
 *
 * @param rule The rule the selector is in.
 * @param selector The selector.
 * @param root The block's root class name.
 * @param at The key the rule is known by and the place it has in the stylesheet's order.
 */
export const keptOf = (
  rule: SourceRule,
  selector: string,
  root: string,
  at: { readonly key: string; readonly index: number },
): Kept => ({
  key: at.key,
  index: at.index,
  selector,
  root,
  file: rule.file,
  line: rule.line,
  media: rule.media,
  container: rule.container,
  props: propsOf(rule.declarations),
});

/**
 * The rules inside the blocks the converter leaves whole (`@supports`, a condition it does not read): they stay in
 * the stylesheet, so a rule moved onto its own child must still win over them where it does today. Each takes the
 * place of its block among the rules (half a step after the last rule before it), and no query: it can meet any rule.
 *
 * @param sheet The stylesheet read.
 * @param root The block's root class name.
 */
export const keptInSkipped = (sheet: Stylesheet, root: string): Kept[] => {
  const steps = sheet.rules.reduce<number[]>(
    (all, rule) => [...all, (all.at(-1) ?? 0) + rule.selectors.length],
    [0],
  );

  return sheet.skipped.flatMap((skip, at) =>
    skip.rules.flatMap((rule, inBlock) =>
      rule.selectors.map((selector, inList) =>
        keptOf(
          { ...rule, media: undefined, container: undefined },
          selector,
          root,
          {
            key: `skip.${at}.${inBlock}.${inList}`,
            index: (steps[skip.after] ?? 0) + 0.5,
          },
        ),
      ),
    ),
  );
};
