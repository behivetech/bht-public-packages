import { holds, type Conditions } from "./native-plan.js";
import { sheetReader } from "./native-brand.js";
import { nativePayloadOf } from "./native-runtime.js";
import type {
  NativeBrand,
  NativeRule,
  NodeStates,
  Scheme,
} from "./native-types.js";
import { hasOwn } from "./override.js";
import type { AnyBlock, Position } from "./types.js";

/** What the override resolves against: the same environment as the block it overrides. */
interface OverrideEnvironment {
  readonly width: number;
  readonly reducedMotion: boolean;
  readonly rootStates: NodeStates;
}

/** A node the override styles: its position among its siblings and its interaction states. */
interface OverrideNode {
  readonly position?: Position;
  readonly states?: NodeStates;
}

/** The entries an override block adds to the block it overrides, by node. */
export interface OverrideEntries {
  /** The override's root entries, after the block's own on the root. */
  readonly root: (node: OverrideNode) => object[];
  /** The override root's text properties, which every child of the block inherits (the `~text` twins). */
  readonly inherited: () => object[];
  /** The override's own entries for one child, empty when it does not declare that child. */
  readonly child: (name: string, node: OverrideNode) => object[];
}

const isTwin = (rule: NativeRule): boolean => rule.key.endsWith("~text");

/**
 * Reads an override block's native entries for the variants it shares with the block that is on. It reads
 * the override's plan and sheet directly, so the override never warns about a variant or a child the block
 * has and it does not.
 *
 * @param styles The override block, as its generated `<name>.block.native.ts` exports it.
 * @param on The variants of the block that are on.
 * @param colors The color scheme whose sheet is used, and the brand it is read in, when the app gives one.
 * @param environment The window width, reduced motion and the root's states, as the block's own resolve has them.
 */
export const overrideEntries = (
  styles: AnyBlock,
  on: ReadonlySet<string>,
  colors: { readonly scheme: Scheme; readonly brand?: NativeBrand },
  environment: OverrideEnvironment,
): OverrideEntries => {
  const payload = nativePayloadOf(styles);
  const readSheet = sheetReader(payload, colors.scheme, colors.brand);
  const active = new Set(
    [...on].filter((variant) => hasOwn(styles.definition.variants, variant)),
  );
  const pick = (
    rules: readonly NativeRule[] | undefined,
    node: OverrideNode,
  ): object[] => {
    const conditions: Conditions = {
      ...environment,
      active,
      position: node.position,
      states: node.states ?? {},
    };

    return (rules ?? [])
      .filter((rule) => !isTwin(rule) && holds(rule.when, conditions))
      .flatMap((rule) => readSheet(rule.key) ?? []);
  };
  const childPlan = (name: string): readonly NativeRule[] | undefined =>
    payload && hasOwn(payload.plan.children, name)
      ? (payload.plan.children as Record<string, NativeRule[]>)[name]
      : undefined;

  return {
    root: (node) => pick(payload?.plan.root, node),
    inherited: () =>
      [
        "root~text",
        ...Object.keys(styles.definition.variants ?? {})
          .filter((variant) => active.has(variant))
          .map((variant) => `--${variant}~text`),
      ].flatMap((key) => readSheet(key) ?? []),
    child: (name, node) =>
      hasOwn(styles.definition.children, name)
        ? pick(childPlan(name), node)
        : [],
  };
};
