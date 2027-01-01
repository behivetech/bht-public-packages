import { a11yOf } from "./a11y-merge.js";
import { nativeA11y } from "./a11y-native.js";
import type { A11yRuntime } from "./a11y-types.js";
import {
  holds,
  statesUsed,
  usesPosition,
  type Conditions,
} from "./native-plan.js";
import { sheetReader } from "./native-brand.js";
import { nativePayloadOf } from "./native-runtime.js";
import { overrideEntries } from "./override-native.js";
import { usableOverride } from "./override.js";
import type {
  NativeProps,
  HitSlop,
  NativeResolveInput,
  NativeResolvedBlock,
  NativeRule,
  NodeStates,
} from "./native-types.js";
import type { AnyBlock, Position, VariantProps } from "./types.js";
import { warnInDevelopment } from "./warn.js";

const hasOwn = (object: object | undefined, key: string): boolean =>
  object !== undefined && Object.prototype.hasOwnProperty.call(object, key);

const isTwin = (rule: NativeRule): boolean => rule.key.endsWith("~text");

/**
 * Resolves a block to its React Native styles with no React and no state: the native twin of
 * `resolveBlock`, imported from `@behivetech/blocks.core/native`. It walks each node's
 * plan, keeps the rules whose conditions hold (the variant is on, the state is true, the position matches,
 * the breakpoint is reached, reduced motion is on) and returns the matching entries of the scheme's sheet in
 * plan order, so a child's `style` is its base entry followed by its entry under each rule that applies,
 * in the order the web cascade would apply them (not of the call). The state, the position, the window
 * width and reduced motion are the caller's to give: `useBlock` reads them from the device and the handlers.
 * The accessibility props are the node's `a11y` merged as on the web (contract 7.1: fixed, then each active
 * variant's, then `input.a11y`) and mapped to React Native's props (`role`, `accessibilityState`, ...).
 *
 * With `input.styles`, an override block, its entries come after the block's own on the root, and on each
 * child it declares (its base entry, then its entry under each variant it shares that is on), so an
 * override wins over every entry of the block it overrides. Its root's text properties are inherited like
 * the block's: they go to every child of the block, after the block's own inherited text and before the
 * child's own entries, as CSS inheritance ranks them, so a child's own declaration still beats them.
 *
 * It never throws (contract D26). A block made by `defineBlock` instead of the builder's native module
 * has no styles to read: it warns in development and returns an empty `style`.
 *
 * @param block A block, as the generated `<name>.block.native.ts` exports it.
 * @param variants Flat booleans, one optional key per variant the block declares.
 * @param input The color scheme, the window width, reduced motion and the root's position and states; each
 * optional (`child(name, { position, states })` takes a child's); and `styles`, an override block (a
 * component's `styles` prop) as its generated `<name>.block.native.ts` exports it, typed by
 * `StylesFor<typeof block>`. A block with the target's own name is skipped, with a warning in development.
 * @returns The root's props and `child(name)`, which returns a child's props.
 */
export const resolveBlock = <B extends AnyBlock>(
  block: B,
  variants: VariantProps<B>,
  input: NativeResolveInput<B> = {},
): NativeResolvedBlock<B> => {
  const { name, definition } = block;
  const payload = nativePayloadOf(block);
  const scheme = input.scheme ?? "light";
  const readSheet = sheetReader(payload, scheme, input.brand);
  const given: Readonly<Record<string, boolean | undefined>> = variants;
  const active = new Set(
    Object.keys(given).filter((variant) => {
      const known = hasOwn(definition.variants, variant);

      if (!known) {
        warnInDevelopment(
          () => `${name} has no variant "${variant}"; it is skipped`,
        );
      }

      return known && given[variant];
    }),
  );

  if (!payload) {
    warnInDevelopment(
      () =>
        `${name} has no native styles: import it from its .block.native module, which the builder writes (pnpm block:build)`,
    );
  }

  const rootA11y = a11yOf(definition, active, undefined, input.a11y);
  const plan = (childName: string): readonly NativeRule[] | undefined =>
    payload && hasOwn(payload.plan.children, childName)
      ? (payload.plan.children as Record<string, NativeRule[]>)[childName]
      : undefined;
  const environment = {
    active,
    width: input.width ?? 0,
    reducedMotion: input.reducedMotion === true,
  };
  /** The node's states with `disabled` and `invalid` from its merged accessibility state (`states.disabled`, `states.invalid`). */
  const withA11yStates = (
    states: NodeStates | undefined,
    a11y: { disabled?: boolean; invalid?: boolean },
  ): NodeStates => ({
    ...states,
    disabled: a11y.disabled === true,
    invalid: a11y.invalid === true,
  });
  const rootStates = withA11yStates(input.states, rootA11y);
  const styleOf = (
    rules: readonly NativeRule[] | undefined,
    node: { position?: Position; states?: NodeStates },
  ): object[] => {
    const conditions: Conditions = {
      ...environment,
      position: node.position,
      states: node.states ?? {},
      rootStates,
    };

    return (rules ?? [])
      .filter((rule) => holds(rule.when, conditions))
      .flatMap((rule) => readSheet(rule.key) ?? []);
  };

  const override = (() => {
    const styles = usableOverride(block, input.styles);

    return styles
      ? overrideEntries(
          styles,
          active,
          { scheme, brand: input.brand },
          { ...environment, rootStates },
        )
      : undefined;
  })();

  const child = (
    childName: string,
    childInput: {
      position?: Position;
      states?: NodeStates;
      a11y?: A11yRuntime;
    } = {},
  ): NativeProps => {
    const rules = plan(childName);

    if (!hasOwn(definition.children, childName)) {
      warnInDevelopment(() => `${name} has no child "${childName}"`);
    }
    if (usesPosition(rules) && childInput.position === undefined) {
      warnInDevelopment(
        () =>
          `${name} child "${childName}" has nth rules: pass its position, childProps("${childName}", { position: { index, count } }); they do not match without it`,
      );
    }

    const twins = (rules ?? []).filter(isTwin);
    const own = (rules ?? []).filter((rule) => !isTwin(rule));
    const a11y = a11yOf(definition, active, childName, childInput.a11y);
    const node = {
      position: childInput.position,
      states: withA11yStates(childInput.states, a11y),
    };

    return {
      style: override
        ? [
            ...styleOf(twins, node),
            ...override.inherited(),
            ...styleOf(own, node),
            ...override.child(childName, node),
          ]
        : styleOf(rules, node),
      ...colorsOf(`__${childName}`),
      ...nativeA11y(a11y),
    };
  };

  /** The `::placeholder` and `::selection` colors of a node, which are props and not styles (the builder wrote them as entries of their own). */
  const colorsOf = (scopeKey: string): Partial<NativeProps> => {
    const placeholder = readSheet(`${scopeKey}::placeholder`) as
      { color?: string } | undefined;
    const selection = readSheet(`${scopeKey}::selection`) as
      { color?: string } | undefined;

    return {
      ...(placeholder ? { placeholderTextColor: placeholder.color } : {}),
      ...(selection ? { selectionColor: selection.color } : {}),
    };
  };

  const rootNode = {
    position: input.position,
    states: rootStates,
  };

  return {
    root: {
      style: [
        ...styleOf(payload?.plan.root, rootNode),
        ...(override?.root(rootNode) ?? []),
      ],
      ...colorsOf("root"),
      ...nativeA11y(rootA11y),
      ...(payload && hasOwn(payload.structure, "hitSlop")
        ? { hitSlop: (payload.structure as { hitSlop?: HitSlop }).hitSlop }
        : {}),
    },
    child: child as NativeResolvedBlock<B>["child"],
  };
};

/** The node name of the root, in `statesNeeded` and in the hook's state; no child can have it, a child's name starts with a letter. */
export const ROOT_NODE = "@root";

/**
 * The interaction states a node's rules can use now, which is what the hook needs to know to attach handlers:
 * those of the node's own rules whose variant is on, and for the root also the root's states that a child's
 * rule waits on (`states.hover.children.label`). Pure and quiet: it warns about nothing. Not public API.
 *
 * @param node `ROOT_NODE` or a child's name.
 */
export const statesNeeded = <B extends AnyBlock>(
  block: B,
  variants: VariantProps<B>,
  node: string,
): string[] => {
  const payload = nativePayloadOf(block);
  const given: Readonly<Record<string, boolean | undefined>> = variants;
  const active = new Set(
    Object.keys(given).filter(
      (variant) => hasOwn(block.definition.variants, variant) && given[variant],
    ),
  );
  const children = payload
    ? (Object.values(payload.plan.children) as NativeRule[][])
    : [];
  const own = statesUsed(
    node === ROOT_NODE
      ? payload?.plan.root
      : (payload?.plan.children as Record<string, NativeRule[]> | undefined)?.[
          node
        ],
    active,
  );
  const nested =
    node === ROOT_NODE
      ? children.flatMap((rules) => statesUsed(rules, active, "rootState"))
      : [];

  return [...new Set([...own, ...nested])];
};
