import { BlockError } from "./block-error.js";
import { checkNode, isRecord } from "./check-node.js";
import { isValidKey } from "./names.js";
import type { Block, BlockDefinition, Checked } from "./types.js";

const NAME_PATTERN = /^\S+$/;

/** Visits each entry of a `children` or `variants` map, after checking the map and its keys. */
const eachNamed = (
  path: string,
  map: unknown,
  visit: (name: string, node: unknown) => void,
): void => {
  if (map !== undefined) {
    if (!isRecord(map)) {
      throw new BlockError(`${path} must be an object`);
    }

    for (const [name, node] of Object.entries(map)) {
      if (!isValidKey(name)) {
        throw new BlockError(
          `${path}: "${name}" is not a valid name (camelCase, starting with a lower-case letter, no two capitals in a row)`,
        );
      }
      visit(name, node);
    }
  }
};

/**
 * The children a state or an `nth` entry of the root, a variant or a child nests (`states.hover.children.label`,
 * `nth.last.children.cell`): each must be declared at the top level, and holds style properties only.
 */
const checkNestedChildren = (
  path: string,
  node: unknown,
  declared: ReadonlySet<string>,
): void => {
  for (const group of ["states", "nth"] as const) {
    const entries = isRecord(node) ? node[group] : undefined;

    if (isRecord(entries)) {
      for (const [key, entry] of Object.entries(entries)) {
        eachNamed(
          `${path}.${group}.${key}.children`,
          isRecord(entry) ? entry.children : undefined,
          (name, child) => {
            if (!declared.has(name)) {
              throw new BlockError(
                `${path}.${group}.${key}.children: "${name}" is not declared in the top-level children`,
              );
            }
            checkNode(
              "stateChild",
              `${path}.${group}.${key}.children.${name}`,
              child,
            );
          },
        );
      }
    }
  }
};

/**
 * Every `unless` under a node's `states`, at any depth (a state may nest states), as `[path, unless]`: its
 * `variants` must be variants of the block.
 */
const unlessesOf = (
  path: string,
  states: unknown,
): Array<readonly [string, unknown]> =>
  isRecord(states)
    ? Object.entries(states).flatMap(([state, entry]) => {
        const at = `${path}.states.${state}`;

        return isRecord(entry)
          ? [
              ...(entry.unless === undefined
                ? []
                : [[at, entry.unless] as const]),
              ...unlessesOf(at, entry.states),
            ]
          : [];
      })
    : [];

/** The nodes of a definition with the path of each: the root, each child, each variant and each child a variant changes. */
const nodesOf = (
  blockName: string,
  definition: Record<string, unknown>,
): Array<readonly [string, unknown]> => {
  const named = (
    path: string,
    map: unknown,
  ): Array<readonly [string, unknown]> =>
    isRecord(map)
      ? Object.entries(map).map(
          ([key, node]) => [`${path}.${key}`, node] as const,
        )
      : [];
  const variants = named(`${blockName}.variants`, definition.variants);

  return [
    [blockName, definition],
    ...named(`${blockName}.children`, definition.children),
    ...variants,
    ...variants.flatMap(([path, node]) =>
      named(`${path}.children`, isRecord(node) ? node.children : undefined),
    ),
  ];
};

/** The variants a state may name in `unless` are the block's own (contract 984, 3.3). */
const checkUnlessVariants = (
  blockName: string,
  definition: Record<string, unknown>,
): void => {
  const declared = isRecord(definition.variants)
    ? Object.keys(definition.variants)
    : [];

  for (const [path, node] of nodesOf(blockName, definition)) {
    for (const [at, unless] of unlessesOf(
      path,
      isRecord(node) ? node.states : undefined,
    )) {
      const missing = (
        isRecord(unless) && Array.isArray(unless.variants)
          ? unless.variants
          : []
      ).find((variant) => !declared.includes(variant as string));

      const onChild = path !== blockName && !/\.variants\.[^.]+$/.test(path);

      if (
        onChild &&
        isRecord(unless) &&
        Array.isArray(unless.variants) &&
        unless.variants.length > 0
      ) {
        throw new BlockError(
          `${at}.unless: variants are only valid on the root and on a variant (a modifier class sits on the root element, so \`:not(.Root--v)\` on a child would always match)`,
        );
      }
      if (missing !== undefined) {
        throw new BlockError(
          `${at}.unless: "${String(missing)}" is not a variant of ${blockName} (it has ${declared.length ? declared.join(", ") : "none"})`,
        );
      }
    }
  }
};

/** Validates a definition at run time, for what the types cannot see (plain JavaScript, casts). The builder repeats the check at build time, naming the file. */
const validateDefinition = (blockName: string, definition: unknown): void => {
  const root = checkNode("root", blockName, definition);
  const declared = new Set<string>();

  eachNamed(`${blockName}.children`, root.children, (name, child) => {
    declared.add(name);
    checkNode("child", `${blockName}.children.${name}`, child);
  });
  eachNamed(`${blockName}.children`, root.children, (name, child) => {
    checkNestedChildren(`${blockName}.children.${name}`, child, declared);
  });

  checkNestedChildren(blockName, root, declared);
  checkUnlessVariants(blockName, root);
  eachNamed(`${blockName}.variants`, root.variants, (variant, node) => {
    const variantPath = `${blockName}.variants.${variant}`;
    const checked = checkNode("variant", variantPath, node);

    checkNestedChildren(variantPath, checked, declared);

    eachNamed(`${variantPath}.children`, checked.children, (name, child) => {
      if (!declared.has(name)) {
        throw new BlockError(
          `${variantPath}.children: "${name}" is not declared in the top-level children`,
        );
      }
      checkNode("child", `${variantPath}.children.${name}`, child);
      checkNestedChildren(`${variantPath}.children.${name}`, child, declared);
      if (isRecord(child) && child.vars !== undefined) {
        throw new BlockError(
          `${variantPath}.children.${name}: "vars" is not valid under a variant: declare it on the child itself (childProps reads the child's own vars)`,
        );
      }
    });
  });
};

/** Where there is a `process`, its environment; the read below is the one a bundler replaces. */
declare const process: { env: { NODE_ENV?: string } };

/**
 * Validates a definition while developing, and not in production: the builder repeats every check at build
 * time, so a production bundle carries none of them (`check-node` and its tables), which a page would
 * otherwise load for each block it uses. Only the read of the environment is in the condition, written in the
 * branch itself and not behind a helper, so a bundler that replaces `process.env.NODE_ENV` (Vite, Astro,
 * esbuild `--define`, Next, Metro) turns it into a constant and drops the call; a minifier does not look
 * through a function. Where there is no `process` and nothing replaced it, the read throws a `ReferenceError`, which
 * counts as production; any other error, a `BlockError` first, is rethrown. (The
 * `__DEV__` flag `warnInDevelopment` also reads is left out: a branch on it would not fold on the web.)
 */
const validateInDevelopment = (name: string, definition: unknown): void => {
  try {
    // eslint-disable-next-line turbo/no-undeclared-env-vars -- read in the consumer's bundle at run time, not an input of any task of this repo
    if (process.env.NODE_ENV !== "production") {
      validateDefinition(name, definition);
    }
  } catch (error) {
    // only a missing `process` (nothing replaced the read) is production; every other error is real, a BlockError first
    if (!(error instanceof ReferenceError)) {
      throw error;
    }
  }
};

/**
 * Freezes `value` and everything under it, so a block file cannot change a definition after the call (`block lint`
 * reads the definition where it is written, and a later `Object.assign` would put something else in it). Not
 * recursive on a frozen object: a block named by `inside` was frozen by its own `defineBlock`.
 */
const deepFreeze = (value: unknown): void => {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
};

/**
 * Defines a block: the one place a component's root class name, children and variants are
 * written. The definition goes directly in the call so child and variant names are captured as
 * literal types, which is what makes an unknown variant or child a type error elsewhere. It is
 * also validated at run time, because the types cannot see plain JavaScript.
 *
 * @param name The root class name, written once, e.g. `BHT__Button`.
 * @param definition Root style properties, `children`, `variants`, `states`, `nth`, `media` and the `web`
 * and `native` hatches.
 * @returns The block: its name and its definition, unchanged and frozen: assigning to it throws.
 * @throws BlockError When a key is unknown or in the wrong place, or a variant names a child the
 * block does not declare.
 * @example
 * ```ts
 * const button = defineBlock("BHT__Button", {
 *   alignItems: "center",
 *   children: { label: { fontWeight: "600" } },
 *   variants: { iconOnly: { paddingInline: 0 } },
 * });
 * ```
 */
export const defineBlock = <
  const N extends string,
  const D extends BlockDefinition,
>(
  name: N,
  definition: D & Checked<D>,
): Block<N, D> => {
  if (typeof name !== "string" || !NAME_PATTERN.test(name)) {
    throw new BlockError(
      "a block name must be a non-empty string with no whitespace",
    );
  }
  validateInDevelopment(name, definition);

  deepFreeze(definition);

  // The brand exists only in the types (it makes a block something only `defineBlock` can make).
  return Object.freeze({ name, definition }) as unknown as Block<N, D>;
};
