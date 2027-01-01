import { useEffect, useState } from "react";
import { a11yOf } from "./a11y-merge.js";
import type { A11yRuntime } from "./a11y-types.js";
import { useBlockBrand, useBlockScheme } from "./block-scheme.js";
import {
  dropUnrendered,
  handlersFor,
  nodeKey,
  pruneStale,
  setState,
  withConsumer,
  type Interaction,
} from "./native-handlers.js";
import { useEnvironment } from "./native-environment.js";
import { nativePayloadOf } from "./native-runtime.js";
import type {
  NativeChildInput,
  NativeProps,
  NativeRootInput,
  NativeRootOptions,
  StateName,
} from "./native-types.js";
import {
  ROOT_NODE,
  resolveBlock,
  statesNeeded,
} from "./resolve-block.native.js";
import { warnInDevelopment } from "./warn.js";
import type {
  AnyBlock,
  ArgFor,
  ChildPropsFn,
  Position,
  VariantProps,
} from "./types.js";

/**
 * The props to spread on a block's elements: `rootProps` on the root, `childProps("name")` on a child.
 * One call for every platform; this is the native one, imported from `@behivetech/blocks.core/native`, and the call site is the one the web uses: `useBlock(block, variants, options)`.
 *
 * It is a real hook: it reads the color scheme and the brand (the app's `BlockSchemeProvider`, else the device's scheme and the registry's colors), the
 * window width and reduced motion when a rule waits on them, and keeps the interaction state of each node,
 * so it must be called on every render, never conditionally. It returns `style` arrays that follow the
 * variants given and what holds now: a child's array holds its base style, then its style under each rule
 * that applies (a variant, a state, a position, a breakpoint, reduced motion), in the order the web cascade
 * would apply them. A node whose rules wait on a state gets the handlers that track it (`onPressIn` and
 * `onPressOut`, `onHoverIn` and `onHoverOut`, `onFocus` and `onBlur`) in its props, so spread them on a
 * `Pressable` (or the element that fires those events). Each rendered copy of a repeated child has its own
 * state, keyed by the position it is given, else by the order of its `childProps` call in the render; the state of a
 * copy that is no longer rendered is dropped. The accessibility props follow the same variants (`role`, `accessibilityState`,
 * `accessibilityLabel`, ... from the node's `a11y`, contract 7.1), and a node whose `a11y.disabled` holds
 * keeps every interaction state false, so a disabled control shows no hover or pressed style.
 *
 * @param block A block, as the generated `<name>.block.native.ts` exports it.
 * @param variants Flat booleans, one optional key per variant the block declares.
 * @param options `styles`, an override block made by `defineBlock` (a component forwards its `styles` prop);
 * the consumer's `style`, appended after the block's own and the override's on the root; the root's `position`
 * among its siblings, which its `nth` rules need; the consumer's `handlers`, called after the hook's own; and
 * the root's runtime `a11y` (`{ label }`), required, with a `label` or a `labelledBy`, when the root's role needs one
 * (or `named: true`, when the consumer's `accessibilityLabel` reaches the element through the props the renderer spreads).
 * @returns `[rootProps, childProps]`; `childProps("name", { position, handlers })` takes a child's position,
 * which a child with `nth` rules must be given (the types require it), its runtime `a11y` (required for a role that
 * needs a label) and the consumer's handlers for that child, called after the hook's own.
 * @example
 * ```tsx
 * const [rootProps, childProps] = useBlock(button, { [variant]: true, loading }, { style });
 * return <Pressable {...rootProps}><Text {...childProps("label")}>{label}</Text></Pressable>;
 * ```
 */
export const useBlock = <B extends AnyBlock>(
  block: B,
  variants: VariantProps<B>,
  ...rest: ArgFor<NativeRootInput<B>>
): readonly [
  rootProps: NativeProps,
  childProps: ChildPropsFn<B, NativeProps, NativeChildInput>,
] => {
  const options = (rest[0] ?? {}) as NativeRootOptions<B> & {
    a11y?: A11yRuntime;
  };
  const scheme = useBlockScheme();
  const brand = useBlockBrand();
  const environment = useEnvironment(nativePayloadOf(block));
  const [stored, setInteraction] = useState<Interaction>({});
  const needed = (name: string) => statesNeeded(block, variants, name);
  const interaction = pruneStale(stored, needed);

  if (interaction !== stored) {
    // a state whose variant went off cannot be released any more: clear it now, in this render
    setInteraction(interaction);
  }
  const on = new Set(
    Object.entries(variants as Record<string, boolean | undefined>).flatMap(
      ([variant, value]) => (value ? [variant] : []),
    ),
  );
  // a disabled node reports no interaction: its flags stay false (contract 10.2)
  const disabled = (node: string | undefined, runtime?: A11yRuntime) =>
    a11yOf(block.definition, on, node, runtime).disabled === true;
  const rootDisabled = disabled(undefined, options.a11y);
  const { root, child } = resolveBlock(block, variants, {
    scheme,
    brand,
    styles: options.styles,
    ...environment,
    position: options.position,
    states: rootDisabled ? undefined : interaction[ROOT_NODE],
    a11y: options.a11y,
  });
  const handlersOf = (key: string, name: string, off: boolean) =>
    handlersFor(needed(name), (state: StateName, value: boolean) =>
      // a disabled node takes no new state, but still lets go of one it had (the out events)
      off && value
        ? undefined
        : setInteraction((previous) => setState(previous, key, state, value)),
    );
  const style =
    options.style === undefined
      ? root.style
      : [...root.style, options.style as object];

  // the keys this render asks for, and how many copies of each child it has asked for so far
  const rendered = new Set<string>([ROOT_NODE]);
  const calls = new Map<string, number>();
  const counts = new Map<string, number>();
  const phase = { rendering: true };

  useEffect(() => {
    // the render is over: a later call (from an event handler) is not another copy
    phase.rendering = false;
    // a node that is no longer rendered never gets its out event: forget its state
    setInteraction((previous) => dropUnrendered(previous, rendered, counts));
  });

  const childProps = (
    name: string,
    input: {
      position?: Position;
      a11y?: A11yRuntime;
    } & NativeChildInput = {},
  ): NativeProps => {
    const order = phase.rendering ? (calls.get(name) ?? 0) : 0;

    if (
      !phase.rendering &&
      input.position === undefined &&
      needed(name).length > 0
    ) {
      warnInDevelopment(
        () =>
          `${block.name} child "${name}" has state rules and childProps("${name}") was called outside the render that called useBlock, with no position: its copies share one state. Call it while rendering, and in a list pass the position from the item's index: childProps("${name}", { position: { index, count } })`,
      );
    }
    const key = nodeKey(name, input.position, order);

    calls.set(name, order + 1);
    // how many copies this render shows: the largest `count` a position gave, else the calls made
    counts.set(
      name,
      Math.max(counts.get(name) ?? 0, input.position?.count ?? 0, order + 1),
    );
    rendered.add(key);

    const off = disabled(name, input.a11y);
    const props = (child as (name: string, input: object) => NativeProps)(
      name,
      {
        position: input.position,
        states: off ? undefined : interaction[key],
        a11y: input.a11y,
      },
    );

    return {
      ...props,
      // the device's values first: the block's own and the override's declarations win over them
      ...(input.baseStyle === undefined
        ? {}
        : { style: [input.baseStyle, ...props.style] }),
      ...withConsumer(handlersOf(key, name, off), input.handlers),
    };
  };

  return [
    {
      ...root,
      ...(options.hitSlop != null && { hitSlop: options.hitSlop }),
      style,
      ...withConsumer(
        handlersOf(ROOT_NODE, ROOT_NODE, rootDisabled),
        options.handlers,
      ),
    },
    childProps as ChildPropsFn<B, NativeProps, NativeChildInput>,
  ];
};
