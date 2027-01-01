import {
  NATIVE_STATES,
  PRINT,
  PSEUDO_KEYS,
  REDUCED_MOTION,
  STATE_KEYS,
  WEB_AT_RULES,
} from "@behivetech/blocks.core/build";
import { within, type Where } from "./build-error.js";
import {
  MAPPED_COLORS,
  MAPPED_PSEUDO,
  mappedColor,
  pseudoColorBlock,
} from "./native-colors.js";
import { TEXT_PROPERTIES } from "./native-rules.js";
import { partition, type Node, type Parts } from "./partition.js";
import { named } from "./rules.js";
import {
  childSelector,
  insideSelector,
  PSEUDO_SELECTORS,
  rootSelector,
  STATE_SELECTORS,
  variantChildSelector,
  variantSelector,
} from "./selectors.js";

/*
 * The builder's report of every use of an escape hatch (contract 563, 4.5, 4.6 and 5.4): what only the web
 * says (`web`), what only native says (`native`) and the text properties a state, `nth` or `media` entry of
 * the root sets, which a child does not inherit on native. It does not judge: a hatch is allowed, the report
 * makes what a platform lacks visible.
 */

/** A node of the block with its selector on the web and where it is in the definition. */
interface Reported {
  readonly selector: string;
  readonly parts: Parts;
  readonly where: Where;
  /** Whether the node is the root or a variant of it, the nodes whose text properties reach the children on native. */
  readonly rootNode: boolean;
  /** Whether the node is a variant or a child of one: `::placeholder` and `::selection` are read from base nodes only. */
  readonly inVariant: boolean;
}

/** What the report says of an at-rule key of `web`. */
const atRuleMessage = (key: string): string =>
  key.startsWith(WEB_AT_RULES.container)
    ? `${key} is written to the CSS as a container query (skipped on native)`
    : key.startsWith(WEB_AT_RULES.media)
      ? `${key} is written to the CSS as a media query (skipped on native)`
      : key.startsWith(WEB_AT_RULES.page)
        ? `${key} is written to the CSS; native has no pages (skipped on native)`
        : `${key} is written to the CSS; native has no keyframes (skipped on native)`;

/** What the report says of a `::placeholder` or `::selection` block of a base node: mapped to a prop, or why it is not. */
const mappedMessage = (
  key: string,
  selector: string,
  block: unknown,
): string => {
  const color = mappedColor(block, key);
  const written = `writes the selector ${key.replaceAll("&", selector)}`;
  let message = `${written} (skipped on native)`;

  if (color.kind === "mapped") {
    message = `${written}; its color is the ${MAPPED_COLORS[key]?.prop} prop on native`;
  } else if (color.kind === "unsupported") {
    message = `${written} (skipped on native: ${color.property} is not a universal color, so there is no ${MAPPED_COLORS[key]?.prop})`;
  }

  return message;
};

const webLines = ({ selector, parts, where, inVariant }: Reported): string[] =>
  Object.keys(parts.web).map((key) => {
    const at = within(within(where, "web"), key);
    let message: string;

    if (key.startsWith("@")) {
      message = atRuleMessage(key);
    } else if (Object.hasOwn(MAPPED_COLORS, key) && !inVariant) {
      message = mappedMessage(key, selector, parts.web[key]);
    } else if (key.startsWith("&")) {
      message = `writes the selector ${key.replaceAll("&", selector)} (skipped on native)`;
    } else {
      message = "a web-only declaration (skipped on native)";
    }

    return `${at.path}: ${message}`;
  });

/**
 * The `web` and the named keys (`nth`, `states`, `pseudo`) of a `media` entry, written to the CSS and skipped on
 * native (the renderer reads the accessibility setting itself), and the `print` entry as a whole: native has no print.
 */
const mediaLines = ({ parts, where }: Reported): string[] =>
  Object.entries(parts.media).flatMap(([key, entry]) => {
    const at = within(within(where, "media"), key);
    const web =
      typeof entry === "object" && entry !== null && "web" in entry
        ? Object.keys(entry.web as object).map(
            (property) =>
              `${within(within(at, "web"), property).path}: a web-only ${property.startsWith("&") ? "selector block" : "declaration"} under ${key} (skipped on native${key === REDUCED_MOTION ? ": the renderer reads the accessibility setting" : ""})`,
          )
        : [];

    const named = (["nth", "states", "pseudo"] as const)
      .filter(
        (group) =>
          typeof entry === "object" &&
          entry !== null &&
          Object.hasOwn(entry, group),
      )
      .map(
        (group) =>
          `${within(at, group).path}: a named key under ${key}, written to the CSS (skipped on native)`,
      );

    return key === PRINT
      ? [
          `${at.path}: the print entry is written to the CSS; native has no print (skipped on native)`,
          ...web,
          ...named,
        ]
      : [...web, ...named];
  });

/** The lines of one `pseudo` map: the selector each writes, and what native makes of `placeholder` and `selection`. */
const pseudoLines = (
  selector: string,
  pseudo: Node,
  where: Where,
  inVariant: boolean,
): string[] =>
  PSEUDO_KEYS.filter((key) => Object.hasOwn(pseudo, key)).flatMap((key) => {
    const at = within(within(where, "pseudo"), key);
    const entry = pseudo[key];
    const web =
      typeof entry === "object" && entry !== null && "web" in entry
        ? Object.keys(entry.web as object).map(
            (property) =>
              `${within(within(at, "web"), property).path}: a web-only declaration (skipped on native)`,
          )
        : [];
    const mapped = Object.hasOwn(MAPPED_PSEUDO, key)
      ? MAPPED_PSEUDO[key]
      : undefined;

    return [
      `${at.path}: ${
        mapped !== undefined && !inVariant
          ? mappedMessage(mapped, selector, pseudoColorBlock(entry))
          : `writes the selector ${selector}${PSEUDO_SELECTORS[key]} (skipped on native)`
      }`,
      ...web,
    ];
  });

/** The lines of the `states` of a node, at any depth: the selector of each state native does not know, its `unless`, its `web` and its `pseudo`. */
const stateLines = (
  selector: string,
  states: Node,
  where: Where,
  inVariant: boolean,
  onChild = false,
): string[] =>
  STATE_KEYS.filter((key) => Object.hasOwn(states, key)).flatMap((key) => {
    const at = within(within(where, "states"), key);
    const state = `${selector}${STATE_SELECTORS[key]}`;
    const entry = (states[key] ?? {}) as Node;
    const unless = (entry.unless ?? {}) as {
      states?: readonly string[];
      variants?: readonly string[];
    };
    const unknown = (unless.states ?? []).filter(
      (name) => !NATIVE_STATES.includes(name),
    );
    const web = Object.keys((entry.web ?? {}) as object).map(
      (property) =>
        `${within(within(at, "web"), property).path}: a web-only declaration (skipped on native)`,
    );

    return [
      ...(NATIVE_STATES.includes(key)
        ? []
        : [
            `${at.path}: writes the selector ${state} (skipped on native: it has no such state)`,
          ]),
      ...(unknown.length
        ? [
            `${within(at, "unless").path}: ${unknown.join(", ")} ${unknown.length === 1 ? "is a state" : "are states"} native does not know, left out of the condition`,
          ]
        : []),
      ...web,
      ...Object.entries((entry.children ?? {}) as Node).flatMap(
        ([child, definition]) => {
          const childAt = within(within(at, "children"), child);

          return [
            ...(onChild
              ? [
                  `${childAt.path}: a child of a child's own state is written to the CSS (skipped on native: only the root's states restyle children)`,
                ]
              : []),
            ...Object.keys(((definition as Node).web ?? {}) as object).map(
              (property) =>
                `${within(within(childAt, "web"), property).path}: a web-only declaration (skipped on native)`,
            ),
            ...nestedPseudoLines(
              ((definition as Node).pseudo ?? {}) as Node,
              childAt,
            ),
          ];
        },
      ),
      ...pseudoLines(state, (entry.pseudo ?? {}) as Node, at, inVariant),
      ...stateLines(state, (entry.states ?? {}) as Node, at, inVariant),
    ];
  });

/** The lines of the pseudo-elements of a child a state or an `nth` entry nests: written to the CSS, skipped on native. */
const nestedPseudoLines = (pseudo: Node, where: Where): string[] =>
  PSEUDO_KEYS.filter((key) => Object.hasOwn(pseudo, key)).map(
    (key) =>
      `${within(within(where, "pseudo"), key).path}: a pseudo-element of a nested child is written to the CSS (skipped on native)`,
  );

/**
 * The lines of the children the `nth` entries of a node nest (`nth.last.children.cell`): written to the CSS and
 * skipped on native, as a child of a state is, and each one's `web` declarations and `pseudo`.
 */
const nthLines = (nth: Node, where: Where): string[] =>
  Object.keys(nth).flatMap((key) => {
    const at = within(within(where, "nth"), key);
    const children = ((nth[key] as Node | undefined)?.children ?? {}) as Node;

    return Object.entries(children).flatMap(([child, definition]) => {
      const childAt = within(within(at, "children"), child);

      return [
        `${childAt.path}: a child of an nth entry is written to the CSS (skipped on native: it has no sibling position for a child to follow)`,
        ...Object.keys(((definition as Node).web ?? {}) as object).map(
          (property) =>
            `${within(within(childAt, "web"), property).path}: a web-only declaration (skipped on native)`,
        ),
        ...nestedPseudoLines(
          ((definition as Node).pseudo ?? {}) as Node,
          childAt,
        ),
      ];
    });
  });

/** The lines of the `inside` entries of a node: the selector each writes, skipped on native. */
const insideLines = ({ selector, parts, where }: Reported): string[] =>
  Array.isArray(parts.inside)
    ? (parts.inside as unknown[]).flatMap((entry, index) => {
        const at = within(where, `inside[${index}]`);
        const block = (entry as { block?: { name?: unknown } } | null)?.block;
        const variant = (entry as { variant?: unknown } | null)?.variant;

        return typeof block?.name === "string" && typeof variant === "string"
          ? [
              `${at.path}: writes the selector ${insideSelector(block.name, variant, selector)} (skipped on native: pass the ancestor's variant to this component through a provider)`,
            ]
          : [];
      })
    : [];

/** The lines of the named keys of a node: `pseudo`, the states native does not know, and `inside`. */
const namedLines = (node: Reported): string[] => [
  ...pseudoLines(node.selector, node.parts.pseudo, node.where, node.inVariant),
  ...stateLines(
    node.selector,
    node.parts.states,
    node.where,
    node.inVariant,
    !node.rootNode,
  ),
  ...nthLines(node.parts.nth, node.where),
  ...insideLines(node),
];

/** What each key of the `native` hatch is called in the report. */
const NATIVE_KINDS: Readonly<Record<string, string>> = {
  hitSlop: "prop",
  states: "state rule",
};

const nativeLines = ({ parts, where }: Reported): string[] =>
  Object.keys(parts.native).map(
    (key) =>
      `${within(within(where, "native"), key).path}: a native-only ${NATIVE_KINDS[key] ?? "style"} (not in the CSS)`,
  );

const textLines = ({ parts, where, rootNode }: Reported): string[] =>
  rootNode
    ? (["states", "nth", "media"] as const).flatMap((group) =>
        Object.entries(parts[group]).flatMap(([name, entry]) =>
          group === "media" && name === PRINT
            ? []
            : Object.keys(entry as object)
                .filter((property) => TEXT_PROPERTIES.includes(property))
                .map(
                  (property) =>
                    `${within(within(within(where, group), name), property).path}: a text property under ${group}: children do not inherit it on native (contract 5.4)`,
                ),
        ),
      )
    : [];

/**
 * The report of one block: one line per use of `web` (each declaration, each selector it writes, each
 * `@keyframes`), per use of `native`, and per text property of the root's `states`, `nth` or `media` that a
 * child does not inherit on native, each as `<file>: <path>: <what and what it means>`.
 *
 * @param name The block's root class name.
 * @param definition The definition, already compiled without error.
 * @param file The block file, for the lines.
 * @throws BuildError when the definition is not valid (the build reports that first).
 */
export const reportBlock = (
  name: string,
  definition: unknown,
  file: string,
): string[] => {
  const where: Where = { file, path: name };
  const root = partition("root", definition, where);
  const children = named(root.children, "child", within(where, "children"));
  const variants = named(root.variants, "variant", within(where, "variants"));
  const nodes: Reported[] = [
    {
      selector: rootSelector(name),
      parts: root,
      where,
      rootNode: true,
      inVariant: false,
    },
    ...children.map(([child, parts, at]) => ({
      selector: childSelector(name, child),
      parts,
      where: at,
      rootNode: false,
      inVariant: false,
    })),
    ...variants.flatMap(([variant, parts, at]) => [
      {
        selector: variantSelector(name, variant),
        parts,
        where: at,
        rootNode: true,
        inVariant: true,
      },
      ...named(parts.children, "child", within(at, "children")).map(
        ([child, childParts, childAt]) => ({
          selector: variantChildSelector(name, variant, child),
          parts: childParts,
          where: childAt,
          rootNode: false,
          inVariant: true,
        }),
      ),
    ]),
  ];

  return nodes
    .flatMap((node) => [
      ...webLines(node),
      ...namedLines(node),
      ...mediaLines(node),
      ...nativeLines(node),
      ...textLines(node),
    ])
    .map((line) => `${file}: ${line}`);
};
