import {
  CSS_IDENTIFIER,
  isValidKey,
  PAGE_MARGIN_BOXES,
  WEB_AT_RULES,
} from "@behivetech/blocks.core/build";
import { failAt, within, type Where } from "./build-error.js";
import { partition, type Node, type Parts, type Scope } from "./partition.js";
import {
  blockDeclarations,
  isRecord,
  scopeRules,
  type Rule,
} from "./scope-rules.js";
import {
  childSelector,
  rootSelector,
  variantChildSelector,
  variantSelector,
} from "./selectors.js";

export type { Rule } from "./scope-rules.js";

/** An `@keyframes` block: its name and the declarations of each frame. */
export interface Keyframes {
  readonly name: string;
  readonly frames: ReadonlyArray<{
    readonly key: string;
    readonly declarations: readonly string[];
  }>;
}

/** An `@page` block: its prelude (the page name), its declarations and its margin boxes (`@top-left` and the like). */
export interface Page {
  readonly prelude: string;
  readonly declarations: readonly string[];
  readonly boxes: ReadonlyArray<{
    readonly name: string;
    readonly declarations: readonly string[];
  }>;
}

/** What a block compiles to, in file order (contract 5.2). */
export interface BlockCss {
  readonly rules: readonly Rule[];
  readonly keyframes: readonly Keyframes[];
  readonly pages: readonly Page[];
}

const KEYFRAMES_PREFIX = WEB_AT_RULES.keyframes;
/** One keyframe selector: `from`, `to` or a percentage; a comma-separated list of them is one too (`0%, 100%`). */
const FRAME = /^(from|to|\d+(\.\d+)?%)(\s*,\s*(from|to|\d+(\.\d+)?%))*$/;

/** Whether `key` is an at-rule of `web` that a node's own rules do not write: `@keyframes` and `@page` (`@container` and `@media` are the node's). */
const isRootAtRule = (key: string): boolean =>
  key.startsWith("@") &&
  !key.startsWith(WEB_AT_RULES.container) &&
  !key.startsWith(WEB_AT_RULES.media);

/** Refuses an at-rule key of `web` that is not `@keyframes`, `@page`, `@container` or `@media`. */
const checkAtRules = (parts: Parts, where: Where): void => {
  const unknown = Object.keys(parts.web).find(
    (key) =>
      key.startsWith("@") &&
      !Object.values(WEB_AT_RULES).some((at) => key.startsWith(at)),
  );

  if (unknown) {
    throw failAt(
      within(within(where, "web"), unknown),
      "only these blocks are valid in web: @keyframes <name>, @page <name>, @container <name> (<condition>) and @media (<condition>)",
    );
  }
};

/** The `@page` blocks of the root's `web` (#580): declarations, and the margin boxes, each an object of declarations. */
const pagesOf = (parts: Parts, where: Where): Page[] =>
  Object.entries(parts.web)
    .filter(([key]) => key.startsWith(WEB_AT_RULES.page))
    .map(([key, block]) => {
      const at = within(within(where, "web"), key);
      const prelude = key.slice(WEB_AT_RULES.page.length).trim();

      if (!CSS_IDENTIFIER.test(prelude) || !isRecord(block)) {
        throw failAt(at, "is not an @page block with a page name");
      }
      const entries = Object.entries(block);

      return {
        prelude,
        declarations: blockDeclarations(
          Object.fromEntries(entries.filter(([name]) => !name.startsWith("@"))),
          at,
        ),
        boxes: entries
          .filter(([name]) => name.startsWith("@"))
          .map(([name, box]) => {
            if (!PAGE_MARGIN_BOXES.includes(name)) {
              throw failAt(
                within(at, name),
                `is not a margin box of @page (${PAGE_MARGIN_BOXES.join(", ")})`,
              );
            }

            return {
              name,
              declarations: blockDeclarations(box, within(at, name)),
            };
          }),
      };
    });

/** The keyframes of the root's `web` (contract D20). */
const keyframesOf = (parts: Parts, where: Where): Keyframes[] =>
  Object.entries(parts.web)
    .filter(([key]) => key.startsWith(KEYFRAMES_PREFIX))
    .map(([key, frames]) => {
      const at = within(within(where, "web"), key);

      if (!isRecord(frames)) {
        throw failAt(at, "must be an object of frames");
      }
      const name = key.slice(KEYFRAMES_PREFIX.length);

      if (!CSS_IDENTIFIER.test(name)) {
        throw failAt(at, `"${name}" is not a valid keyframes name`);
      }

      return {
        name,
        frames: Object.entries(frames).map(([frame, block]) => {
          if (!FRAME.test(frame)) {
            throw failAt(within(at, frame), "is not from, to or a percentage");
          }

          return {
            key: frame,
            declarations: blockDeclarations(block, within(at, frame)),
          };
        }),
      };
    });

const checkKey = (where: Where, key: string, what: string): void => {
  if (!isValidKey(key)) {
    throw failAt(
      within(where, key),
      `is not a valid ${what} name (camelCase, starting with a lower-case letter, no two capitals in a row)`,
    );
  }
};

/** Each entry of a `children` or `variants` map, its name checked and its node sorted. */
export const named = (
  map: Node,
  scope: Scope,
  where: Where,
): Array<readonly [string, Parts, Where]> =>
  Object.entries(map).map(([key, node]) => {
    checkKey(where, key, scope === "child" ? "child" : "variant");
    const at = within(where, key);
    const parts = partition(scope, node, at);

    checkAtRules(parts, at);
    if (Object.keys(parts.web).some(isRootAtRule)) {
      throw failAt(
        within(at, "web"),
        "@keyframes and @page are valid in the root's web only",
      );
    }

    return [key, parts, at] as const;
  });

const variantRules = (
  name: string,
  declared: readonly string[],
  variants: ReadonlyArray<readonly [string, Parts, Where]>,
): Rule[] => {
  const owner = { name };
  const names = variants.map(([variant]) => variant);

  return variants.flatMap(([variant, parts, at]) => {
    const children = named(parts.children, "child", within(at, "children"));
    const nested = children.flatMap(([child, childParts, childAt]) => {
      if (!declared.includes(child)) {
        throw failAt(childAt, "is not declared in the top-level children");
      }
      if (Object.keys(childParts.vars).length > 0) {
        throw failAt(
          within(childAt, "vars"),
          "is not valid under a variant: declare it on the child itself (childProps reads the child's own vars)",
        );
      }

      return scopeRules(
        owner,
        names,
        variantChildSelector(name, variant, child),
        childParts,
        childAt,
        {
          declared,
          child: (other) => childSelector(name, other),
          onRoot: false,
        },
      );
    });

    return [
      ...scopeRules(owner, names, variantSelector(name, variant), parts, at, {
        declared,
        child: (child) => childSelector(name, child),
        onRoot: true,
      }),
      ...nested,
    ];
  });
};

/**
 * Compiles a block's definition to its rules (contract 5.2): the root, then each child in the order written,
 * then each variant in the order written (its own rules, then those of the children it changes), with the `@page`
 * and `@keyframes` blocks apart.
 *
 * @param name The block's root class name.
 * @param definition The definition, as `defineBlock` received it.
 * @param file The block file, for the error messages.
 * @throws BuildError naming the file and the key of whatever is not valid.
 */
export const compileBlock = (
  name: string,
  definition: unknown,
  file: string,
): BlockCss => {
  const where: Where = { file, path: name };
  const root = partition("root", definition, where);

  checkAtRules(root, where);
  const children = named(root.children, "child", within(where, "children"));
  const variants = named(root.variants, "variant", within(where, "variants"));
  const owner = { name };
  const names = variants.map(([variant]) => variant);

  return {
    rules: [
      ...scopeRules(owner, names, rootSelector(name), root, where, {
        declared: children.map(([child]) => child),
        child: (child) => childSelector(name, child),
        onRoot: true,
      }),
      ...children.flatMap(([child, parts, at]) =>
        scopeRules(owner, names, childSelector(name, child), parts, at, {
          declared: children.map(([other]) => other),
          child: (other) => childSelector(name, other),
          onRoot: false,
        }),
      ),
      ...variantRules(
        name,
        children.map(([child]) => child),
        variants,
      ),
    ],
    keyframes: keyframesOf(root, where),
    pages: pagesOf(root, where),
  };
};
