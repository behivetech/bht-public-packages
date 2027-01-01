import { WEB_AT_RULES } from "@behivetech/blocks.core/build";
import { within, type Where } from "./build-error.js";
import { flatOf } from "./a11y-pseudo.js";
import { isNode } from "./native-pieces.js";
import { partition, type Node, type Parts } from "./partition.js";
import { named } from "./rules.js";

/*
 * What the accessibility checks read of a block (contract 7.4): the root and each child as they are on the
 * base and under each variant alone over the base. A node's facts are its style, its hatches, its states and its
 * `a11y` with the layers merged in the order the cascade applies them.
 */

/** A node as it is in one configuration. */
export interface NodeFacts {
  /** Where the node is written (the variant's, when the variant restyles it), for a finding's path. */
  readonly where: Where;
  /** The universal style properties. */
  readonly style: Readonly<Record<string, unknown>>;
  /** The `web` hatch, whole. */
  readonly web: Node;
  /** The `native` hatch, whole (`hitSlop`, `states` and native style properties). */
  readonly native: Node;
  /** The universal `states`, by state name. */
  readonly states: Node;
  /** The `pseudo` entries of the node, by pseudo-element name, each layer's entry flattened with its `web` declarations and the layers merged (a later layer wins a property). */
  readonly pseudo: Node;
  /** The merged fixed `a11y`. */
  readonly a11y: Readonly<Record<string, unknown>>;
  /** The conditions that restyle the node (a `media` entry, an `@media` or `@container` block of `web`), print and forced colors left out. */
  readonly conditions: readonly Condition[];
}

/** One condition of a node: what the node writes under it, merged over the base the way a variant is. */
export interface Condition {
  /** How the condition is written, for a finding: `media.sm`, `@media (hover: hover)`. */
  readonly name: string;
  /** The entry or block, as written. */
  readonly entry: Node;
}

/** The block as it is on the base, or with one variant on. */
export interface Config {
  /** `undefined` for the base, else the variant's name. */
  readonly variant?: string;
  readonly root: NodeFacts;
  readonly children: Readonly<Record<string, NodeFacts>>;
}

/** A layer of a node: its parts and where it is written. */
interface Layer {
  readonly parts: Parts;
  readonly where: Where;
}

/** Each state of the layers, its entries merged (a later layer wins a property). */
const mergedStates = (layers: readonly Layer[]): Node => {
  const names = new Set(
    layers.flatMap(({ parts }) => Object.keys(parts.states)),
  );

  return Object.fromEntries(
    [...names].map((state) => [
      state,
      Object.assign(
        {},
        ...layers.map(({ parts }) =>
          isNode(parts.states[state]) ? parts.states[state] : {},
        ),
      ),
    ]),
  );
};

/**
 * Each `pseudo` entry of the layers merged, a later layer winning a property. Each layer's entry is flattened with
 * its own `web` declarations first: a variant that writes only `web.backgroundColor` on a pseudo-element adds one
 * property to the base's `web` ones, as its rule does in the stylesheet, and does not replace them.
 */
const mergedPseudo = (layers: readonly Layer[]): Node => {
  const names = new Set(
    layers.flatMap(({ parts }) => Object.keys(parts.pseudo)),
  );

  return Object.fromEntries(
    [...names].map((name) => [
      name,
      Object.assign(
        {},
        ...layers.map(({ parts }) => flatOf(parts.pseudo[name])),
      ),
    ]),
  );
};

/** The hatch properties a universal color property is overridden through, by hatch. */
const HATCH_NAMES: Readonly<
  Record<"web" | "native", Readonly<Record<string, readonly string[]>>>
> = {
  web: { color: ["color"], backgroundColor: ["backgroundColor", "background"] },
  native: {
    color: ["color"],
    backgroundColor: ["backgroundColor"],
    fontSize: ["fontSize"],
    fontWeight: ["fontWeight"],
  },
};

/**
 * A hatch of the layers merged, a later layer winning. A layer's universal `color` or `backgroundColor` replaces the
 * same color an earlier layer wrote in the hatch (a variant's color beats the base's `native` or `web` one), while
 * inside one layer the hatch wins over the style.
 */
const mergedHatch = (
  layers: readonly Layer[],
  hatch: "web" | "native",
): Node => {
  const merged: Record<string, unknown> = {};

  layers.forEach(({ parts }) => {
    parts.style.forEach(([prop]) =>
      (HATCH_NAMES[hatch][prop] ?? []).forEach((name) => {
        delete merged[name];
      }),
    );
    Object.assign(merged, parts[hatch]);
  });

  return merged;
};

/**
 * The whole queries a `web` at-rule key may take a ring or a target away under: print (a printed page has no focus)
 * and active forced colors (the system restyles the ring). Compared as the whole query, whitespace and case folded:
 * `not print`, `screen, print` and `(forced-colors: none)` apply on screen and are checked.
 */
const EXEMPT_QUERIES = ["print", "(forced-colors:active)"];

const isExempt = (key: string): boolean =>
  key.startsWith(WEB_AT_RULES.media) &&
  EXEMPT_QUERIES.includes(
    key.slice(WEB_AT_RULES.media.length).replace(/\s+/g, "").toLowerCase(),
  );

/** The conditions of the layers: each `media` entry and each `@media` / `@container` block of `web`, in the cascade's order. */
const conditionsOf = (layers: readonly Layer[]): Condition[] =>
  layers.flatMap(({ parts }) => [
    ...Object.entries(parts.media).flatMap(([key, entry]) =>
      key !== "print" && isNode(entry) ? [{ name: `media.${key}`, entry }] : [],
    ),
    ...Object.entries(parts.web).flatMap(([key, entry]) =>
      (key.startsWith(WEB_AT_RULES.media) ||
        key.startsWith(WEB_AT_RULES.container)) &&
      !isExempt(key) &&
      isNode(entry)
        ? [{ name: key, entry }]
        : [],
    ),
  ]);

/** The facts of a node from its layers, base first. */
const factsOf = (layers: readonly Layer[]): NodeFacts => ({
  where: (layers[layers.length - 1] as Layer).where,
  style: Object.fromEntries(layers.flatMap(({ parts }) => parts.style)),
  web: mergedHatch(layers, "web"),
  native: Object.assign({}, mergedHatch(layers, "native"), {
    states: mergedStates(
      layers.map(({ parts, where }) => ({
        where,
        parts: {
          ...parts,
          states: isNode(parts.native.states) ? parts.native.states : {},
        },
      })),
    ),
  }),
  states: mergedStates(layers),
  pseudo: mergedPseudo(layers),
  a11y: Object.assign({}, ...layers.map(({ parts }) => parts.a11y)),
  conditions: conditionsOf(layers),
});

/** A node with no layer of its own in a configuration: it is the base's. */
const orBase = (base: Layer, over: Layer | undefined): Layer[] =>
  over ? [base, over] : [base];

/**
 * The configurations of a block the checks run on: the base, then each variant alone over the base (contract
 * 7.4: the combinations that occur are the renderer's tests to cover).
 *
 * @param name The block's root class name.
 * @param definition The definition, as `defineBlock` received it.
 * @param file The block file, for the paths.
 * @throws BuildError when the definition is not valid (the build reports that first).
 */
export const configsOf = (
  name: string,
  definition: unknown,
  file: string,
): Config[] => {
  const where: Where = { file, path: name };
  const root = partition("root", definition, where);
  const children = named(root.children, "child", within(where, "children"));
  const variants = named(root.variants, "variant", within(where, "variants"));
  const rootLayer: Layer = { parts: root, where };
  const childLayers = Object.fromEntries(
    children.map(([child, parts, at]) => [
      child,
      { parts, where: at } as Layer,
    ]),
  );
  const build = (variant?: { name: string; layer: Layer }): Config => {
    const nested = variant
      ? named(
          variant.layer.parts.children,
          "child",
          within(variant.layer.where, "children"),
        )
      : [];

    return {
      variant: variant?.name,
      root: factsOf(orBase(rootLayer, variant?.layer)),
      children: Object.fromEntries(
        Object.entries(childLayers).map(([child, base]) => {
          const copy = nested.find(([nestedName]) => nestedName === child);

          return [
            child,
            factsOf(orBase(base, copy && { parts: copy[1], where: copy[2] })),
          ];
        }),
      ),
    };
  };

  return [
    build(),
    ...variants.map(([variant, parts, at]) =>
      build({ name: variant, layer: { parts, where: at } }),
    ),
  ];
};
