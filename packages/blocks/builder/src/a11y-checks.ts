import { conditionFindings } from "./a11y-check-conditions.js";
import { contrastFindings } from "./a11y-check-contrast.js";
import { focusFindings } from "./a11y-check-focus.js";
import { nodePaths, structureFindings } from "./a11y-check-structure.js";
import { isInteractive, respondsToPress } from "./a11y-interactive.js";
import { targetFindings } from "./a11y-check-target.js";
import { applyDeclared } from "./a11y-declared.js";
import { configsOf, type Config, type NodeFacts } from "./a11y-facts.js";
import type { Finding } from "./a11y-finding.js";
import { NO_OPTIONS, type A11yOptions } from "./a11y-options.js";
import { BuildError } from "./build-error.js";

/*
 * The accessibility checks of a block (contract 563, 7.4): contrast of the text and of the focus ring, a visible
 * focus style and a usable target on every interactive node, a hidden node that is not operable, variants that
 * announce the state they show, and what native cannot carry. They run on the base and on each variant alone
 * over the base, and read the tokens, never the CSS.
 */

/** The checks of one node in one configuration. */
const nodeFindings = (
  path: string,
  node: NodeFacts,
  config: Config,
  options: A11yOptions,
): Finding[] => {
  const isRoot = node === config.root;
  const { native, surfaces, theme } = options;
  const webComponent = options.webComponent.includes(path);

  return [
    ...(options.notText.includes(path)
      ? []
      : contrastFindings(path, node, config.root, isRoot, {
          surfaces,
          native,
          theme,
          graphic: options.graphic.includes(path),
        })),
    ...focusFindings(path, node, config.root, {
      native,
      webComponent,
      surfaces,
      theme,
    }),
    ...targetFindings(path, node, native, webComponent),
    ...conditionFindings(path, node, webComponent),
    ...(node.a11y.hidden === true &&
    (isInteractive(node.a11y.role) || respondsToPress(node))
      ? [
          {
            id: "a11y/hidden-interactive",
            level: "error" as const,
            path,
            message:
              "the node is hidden from assistive technology and is still interactive: a person cannot reach what they can press",
          },
        ]
      : []),
  ];
};

/** A node of a configuration, with the key path of the node in the base (so a variant's finding points at the node). */
interface Located {
  readonly path: string;
  readonly node: NodeFacts;
}

const nodesOf = (config: Config, base: Config): Located[] => [
  { path: base.root.where.path, node: config.root },
  ...Object.entries(config.children).map(([child, node]) => ({
    path: (base.children[child] as NodeFacts).where.path,
    node,
  })),
];

const keyOf = (finding: Finding): string =>
  `${finding.id}|${finding.path}|${finding.message}`;

/** A finding and the variants it was made with (none: on the base). */
interface Seen {
  readonly finding: Finding;
  readonly variants: string[];
}

/** The finding with the variants it needs named: "(with the primary or danger variant on)". */
const named = ({ finding, variants }: Seen): Finding =>
  variants.length > 0
    ? {
        ...finding,
        message: `${finding.message} (with the ${variants.join(" or ")} variant on)`,
      }
    : finding;

/**
 * Every accessibility finding of a block, errors, warnings and info. A finding a variant shares with the base is
 * listed once, for the base; one a variant makes is listed with the variants' names.
 *
 * @param name The block's root class name.
 * @param definition The definition, already compiled without error.
 * @param file The block file, for the paths.
 * @param options What the package declares (`a11yOptionsOf`): whether it ships native (a web-only package skips
 * the native-only findings and `a11y/role-missing`, since the element or Radix gives the role on the web), the
 * surfaces its blocks sit on, the nodes that carry no text, the keys its native renderer announces itself, and the
 * reasons it gives for warnings the build cannot settle (`declared`: such a finding comes back as a note).
 * @throws BuildError when the definition is not valid (the build reports that first), or a declaration names a
 * node the block does not have or a finding the build does not make.
 */
export const checkA11y = (
  name: string,
  definition: unknown,
  file: string,
  options: A11yOptions = NO_OPTIONS,
): Finding[] => {
  const configs = configsOf(name, definition, file);
  const base = configs[0] as Config;
  const seen = new Map<string, Seen>();
  const known = nodePaths(name, definition, file);
  const stale = (
    [
      ["graphic", options.graphic],
      ["notText", options.notText],
      ["webComponent", options.webComponent],
      ["elementRole", options.elementRole],
    ] as const
  ).flatMap(([key, list]) =>
    list
      .filter((path) => path === name || path.startsWith(`${name}.`))
      .filter((path) => !known.includes(path))
      .map((path) => ({ key, path })),
  )[0];

  if (stale !== undefined) {
    throw new BuildError(
      file,
      stale.path,
      `"${stale.key}" in package.json names no node of ${name} (its nodes: ${known.join(", ")})`,
    );
  }
  for (const config of configs) {
    for (const { path, node } of nodesOf(config, base)) {
      for (const finding of nodeFindings(path, node, config, options)) {
        const known = seen.get(keyOf(finding));

        if (!known) {
          seen.set(keyOf(finding), {
            finding,
            variants: config.variant ? [config.variant] : [],
          });
        } else if (config.variant && known.variants.length > 0) {
          known.variants.push(config.variant);
        }
      }
    }
  }

  return applyDeclared(
    name,
    [
      ...[...seen.values()].map(named),
      ...structureFindings(name, definition, file, options),
    ],
    options.declared,
    file,
  );
};
