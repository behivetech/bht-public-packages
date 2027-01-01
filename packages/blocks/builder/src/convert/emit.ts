import {
  VARIANT_STATE_KEYS,
  WEB_AT_RULES,
} from "@behivetech/blocks.core/build";
import { newUsed, type Used } from "./expr.js";
import {
  group,
  key,
  mapped,
  namedKeyEntries,
  object,
  styleEntries,
  webEntries,
} from "./emit-keys.js";
import {
  slotFilled,
  type BlockModel,
  type NodeModel,
  type WebSlot,
} from "./model.js";
import { stringLiteral } from "./literal.js";

/** The declarations of a media entry's or container query's `web`. */
const slotEntries = (slot: WebSlot, used: Used): string[] =>
  webEntries(slot.decls, used);

/** The `media` entries of a node: style properties, and the `web` of the entry (#578, #580). */
const mediaEntries = (node: NodeModel, used: Used): string[] => {
  const keys = new Set([
    ...node.media.keys(),
    ...[...node.mediaWeb]
      .filter(([, slot]) => slotFilled(slot))
      .map(([name]) => name),
  ]);

  return [...keys].flatMap((name) => {
    const web = node.mediaWeb.get(name);
    const entries = [
      ...styleEntries(node.media.get(name) ?? new Map(), used),
      ...(web ? namedKeyEntries(web, used) : []),
      ...group("web", web ? slotEntries(web, used) : []),
    ];

    return entries.length ? [`${key(name)}: ${object(entries)}`] : [];
  });
};

/** The `@container` blocks of a node's `web`. */
const containerEntries = (node: NodeModel, used: Used): string[] =>
  [...node.containers].flatMap(([prelude, slot]) => {
    const entries = [
      ...slotEntries(slot, used),
      ...namedKeyEntries(slot, used),
    ];

    return entries.length
      ? [`${key(`${WEB_AT_RULES.container}${prelude}`)}: ${object(entries)}`]
      : [];
  });

/** The `@media (<condition>)` blocks of a node's `web` (#866): the queries that are none of the media keys. */
const webMediaEntries = (node: NodeModel, used: Used): string[] =>
  [...node.webMedia].flatMap(([condition, slot]) => {
    const entries = [
      ...slotEntries(slot, used),
      ...namedKeyEntries(slot, used),
    ];

    return entries.length
      ? [`${key(`${WEB_AT_RULES.media}${condition}`)}: ${object(entries)}`]
      : [];
  });

/** The keys of one node of the definition, in the order the cascade reads them (contract 3.3). */
const nodeEntries = (
  node: NodeModel,
  used: Used,
  extra: {
    children?: string[];
    variants?: string[];
    keyframes?: string[];
  } = {},
): string[] => {
  const web = [
    ...webEntries(node.web, used),
    ...webMediaEntries(node, used),
    ...containerEntries(node, used),
    ...(extra.keyframes ?? []),
  ];

  return [
    ...styleEntries(node.style, used),
    ...group("children", extra.children ?? []),
    ...namedKeyEntries(node, used),
    ...group("media", mediaEntries(node, used)),
    ...group("variants", extra.variants ?? []),
    ...group("web", web),
  ];
};

const childEntries = (
  nodes: ReadonlyMap<string, NodeModel>,
  used: Used,
): string[] => mapped(nodes, (node) => object(nodeEntries(node, used)));

/**
 * The text of a block file: the imports, the hooks, and `export const <name> = defineBlock(<root>, { ... })`.
 * Prettier formats it afterwards.
 *
 * @param name The export name, `button`.
 * @param rootClass The root class name, `BHT__Button`.
 * @param source The stylesheet's file name, for the header.
 */
export const emitBlock = (
  model: BlockModel,
  name: string,
  rootClass: string,
  source: string,
): string => {
  const used = newUsed(name);
  const variants = [...model.variants].map(([variant, entry]) => {
    const state = Object.hasOwn(VARIANT_STATE_KEYS, variant)
      ? VARIANT_STATE_KEYS[variant]
      : undefined;

    return `${key(variant)}: ${object([
      ...(state ? [`a11y: { ${state}: true }`] : []),
      ...nodeEntries(entry.node, used, {
        children: childEntries(entry.children, used),
      }),
    ])}`;
  });
  const keyframes = [...model.keyframes].map(
    ([frame, frames]) =>
      `${key(`@keyframes ${frame}`)}: ${object(
        frames.map(
          ([step, map]) => `${key(step)}: ${object(webEntries(map, used))}`,
        ),
      )}`,
  );
  const pages = [...model.pages].map(
    ([page, { decls, boxes }]) =>
      `${key(`${WEB_AT_RULES.page}${page}`)}: ${object([
        ...webEntries(decls, used),
        ...[...boxes].map(
          ([box, map]) => `${key(box)}: ${object(webEntries(map, used))}`,
        ),
      ])}`,
  );
  const body = object(
    nodeEntries(model.root, used, {
      children: childEntries(model.children, used),
      variants,
      keyframes: [...pages, ...keyframes],
    }),
  );
  const groups = [...used.groups].sort();
  const hooks = [...used.hooks.values()].map(
    (hook) => `const ${hook.id} = hook(${key(hook.name)}, ${hook.fallback});`,
  );
  const imports = [
    "defineBlock",
    ...(used.hooks.size ? ["hook"] : []),
    ...(used.css ? ["css"] : []),
  ].sort();

  return [
    `// Converted from ${stringLiteral(source)} by \`block convert\`; this file is the source from here on.`,
    `import { ${imports.join(", ")} } from "@behivetech/blocks.core";`,
    ...(groups.length
      ? [
          `import { tokens } from "@behivetech/blocks.core/tokens";`,
          `const { ${groups.join(", ")} } = tokens;`,
        ]
      : []),
    ...hooks,
    `export const ${name} = defineBlock(${key(rootClass)}, ${body});`,
  ].join("\n");
};
