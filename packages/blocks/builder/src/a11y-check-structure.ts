import {
  NATIVE_UNSUPPORTED_KEYS,
  NATIVE_UNSUPPORTED_ROLES,
  VARIANT_STATE_KEYS,
} from "@behivetech/blocks.core/build";
import type { Finding } from "./a11y-finding.js";
import { BuildError, within, type Where } from "./build-error.js";
import { partition, type Parts } from "./partition.js";
import { named } from "./rules.js";

/*
 * The checks that read the definition as written, not as merged (contract 7.4): `a11y/variant-state`,
 * `a11y/variant-state-name`, `a11y/role-missing` and `a11y/native-unsupported`. `a11y/hidden-interactive` reads
 * the merged node and lives with the configurations.
 */

/** A node as written: its parts, where it is, and the role it has (its own, else the one it inherits). */
interface Written {
  readonly parts: Parts;
  readonly where: Where;
  readonly role: unknown;
}

/** The accessibility state keys a variant of this name stands for, or `undefined` for a name that is not one. */
const stateOf = (variant: string): string | undefined =>
  Object.hasOwn(VARIANT_STATE_KEYS, variant)
    ? VARIANT_STATE_KEYS[variant]
    : undefined;

/**
 * The variant names that are the name of one value of a state, not of the state: `indeterminate` is what HTML and
 * ARIA call the mixed value of `checked`, so a variant of that name that sets `checked: "mixed"` is named for what
 * it announces (contract 7.4, amended in #561).
 */
const VALUE_NAMES: Readonly<
  Record<string, { readonly key: string; readonly value: unknown }>
> = {
  indeterminate: { key: "checked", value: "mixed" },
};

/** Whether a variant sets `key` under the name of the value it gives it. */
const namesValue = (variant: string, key: string, value: unknown): boolean => {
  const named = Object.hasOwn(VALUE_NAMES, variant)
    ? VALUE_NAMES[variant]
    : undefined;

  return named?.key === key && named.value === value;
};

/** `a11y/variant-state` and `a11y/variant-state-name` for one variant. */
const variantFindings = (
  variant: string,
  parts: Parts,
  where: Where,
): Finding[] => {
  const expected = stateOf(variant);
  const stateKeys = Object.keys(parts.a11y).filter((key) =>
    Object.values(VARIANT_STATE_KEYS).includes(key as never),
  );
  const stray = stateKeys.filter(
    (key) => key !== expected && !namesValue(variant, key, parts.a11y[key]),
  );

  return [
    ...(expected && !Object.hasOwn(parts.a11y, expected)
      ? [
          {
            id: "a11y/variant-state",
            level: "error" as const,
            path: where.path,
            message: `a variant named ${variant} is a state and must set a11y.${expected}, or it looks ${variant} and is not announced`,
          },
        ]
      : []),
    ...stray.map((key) => ({
      id: "a11y/variant-state-name",
      level: "warning" as const,
      path: where.path,
      message: `the variant sets a11y.${key} under the name ${variant}: name a variant for the state it announces`,
    })),
  ];
};

/**
 * `a11y/role-missing`: a node with states and no role of its own or on the root. In a web-only package the
 * nodes the package lists as `elementRole` are the ones whose element (or library) gives the role.
 */
const roleFindings = (
  { parts, where, role }: Written,
  elementRole: readonly string[],
): Finding[] =>
  (Object.keys(parts.states).length > 0 ||
    Object.keys((parts.native.states as object | undefined) ?? {}).length >
      0) &&
  role === undefined &&
  !elementRole.includes(where.path)
    ? [
        {
          id: "a11y/role-missing",
          level: "warning",
          path: where.path,
          message:
            "the node has states but neither it nor the root declares a role, so assistive technology cannot tell what responds to them",
        },
      ]
    : [];

/** `a11y/native-unsupported`: each a11y key native has no prop for, and the role it does not have. */
const unsupportedFindings = ({ parts, where }: Written): Finding[] => [
  ...Object.keys(parts.a11y)
    .filter((key) => NATIVE_UNSUPPORTED_KEYS.includes(key))
    .map((key) => ({
      id: "a11y/native-unsupported",
      level: "info" as const,
      path: within(within(where, "a11y"), key).path,
      message: `${key} has no prop on native: it is written on the web only`,
    })),
  ...(typeof parts.a11y.role === "string" &&
  NATIVE_UNSUPPORTED_ROLES.includes(parts.a11y.role)
    ? [
        {
          id: "a11y/native-unsupported",
          level: "info" as const,
          path: within(within(where, "a11y"), "role").path,
          message: `the role ${parts.a11y.role} is not a React Native role: it is written on the web only`,
        },
      ]
    : []),
];

/** Every node of the block as written, with the role it has. */
const writtenOf = (name: string, definition: unknown, file: string) => {
  const where: Where = { file, path: name };
  const root = partition("root", definition, where);
  const children = named(root.children, "child", within(where, "children"));
  const variants = named(root.variants, "variant", within(where, "variants"));
  const rootRole = root.a11y.role;
  const base = Object.fromEntries(
    children.map(([child, parts]) => [child, parts.a11y.role]),
  );
  const nodes: Written[] = [
    { parts: root, where, role: rootRole },
    ...children.map(([, parts, at]) => ({
      parts,
      where: at,
      role: parts.a11y.role ?? rootRole,
    })),
    ...variants.flatMap(([, parts, at]) => [
      { parts, where: at, role: rootRole },
      ...named(parts.children, "child", within(at, "children")).map(
        ([child, childParts, childAt]) => ({
          parts: childParts,
          where: childAt,
          role: childParts.a11y.role ?? base[child] ?? rootRole,
        }),
      ),
    ]),
  ];

  return { nodes, variants };
};

/** The key path of every node of a block as written: the root, each child, each variant and each variant's child. */
export const nodePaths = (
  name: string,
  definition: unknown,
  file: string,
): string[] =>
  writtenOf(name, definition, file).nodes.map(({ where }) => where.path);

/**
 * The `a11y/native-unsupported` notes that are left once the keys the native renderer announces itself are taken
 * out (the package's `nativeAnnounced`).
 *
 * @throws BuildError when a `nativeAnnounced` path under this block is not a key the build would have listed: the
 * declaration is stale or mistyped, and would hide nothing but mislead.
 */
const unannounced = (
  name: string,
  file: string,
  findings: readonly Finding[],
  announced: readonly string[],
): Finding[] => {
  const stale = announced.find(
    (path) =>
      (path === name || path.startsWith(`${name}.`)) &&
      !findings.some((finding) => finding.path === path),
  );

  if (stale !== undefined) {
    throw new BuildError(
      file,
      stale,
      `"nativeAnnounced" in package.json names no accessibility key of ${name} that native lacks a prop for (those are: ${findings.map(({ path }) => path).join(", ") || "none"})`,
    );
  }

  return findings.filter(({ path }) => !announced.includes(path));
};

/**
 * The structural accessibility findings of a block: variants that are states, nodes with states and no role,
 * and keys native cannot carry.
 *
 * @param name The block's root class name.
 * @param definition The definition, already compiled without error.
 * @param file The block file, for the paths.
 * @param options Whether the file ships a native module (a web-only package has nothing native to lack), the
 * nodes whose role the element gives on the web (`elementRole`, read for a web-only package only: a package
 * that ships native declares the role), and the keys with no native prop that the native renderer announces
 * itself (`nativeAnnounced`).
 */
export const structureFindings = (
  name: string,
  definition: unknown,
  file: string,
  options: {
    native?: boolean;
    elementRole?: readonly string[];
    nativeAnnounced?: readonly string[];
  } = {},
): Finding[] => {
  const { native = true, elementRole = [], nativeAnnounced = [] } = options;
  const { nodes, variants } = writtenOf(name, definition, file);

  return [
    ...variants.flatMap(([variant, parts, at]) =>
      variantFindings(variant, parts, at),
    ),
    ...nodes.flatMap((node) => roleFindings(node, native ? [] : elementRole)),
    ...(native
      ? unannounced(
          name,
          file,
          nodes.flatMap(unsupportedFindings),
          nativeAnnounced,
        )
      : []),
  ];
};
