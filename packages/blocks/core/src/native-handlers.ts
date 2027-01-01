import type { NodeStates, StateName } from "./native-types.js";

/*
 * The handlers that tell the hook a node's interaction state changed (contract 5.6, D19): `pressed` between
 * `onPressIn` and `onPressOut`, `hover` between `onHoverIn` and `onHoverOut`, `focusVisible` while the element
 * has focus (React Native has no focus-visible heuristic).
 */

/** A handler as React Native calls it: with an event the block does not read. */
export type Handler = (...args: never[]) => void;

/** The handlers of one node, by prop name. */
export type Handlers = Readonly<Record<string, Handler>>;

/** The prop that turns a state on and the one that turns it off. */
const HANDLER_NAMES: Readonly<
  Record<StateName, readonly [on: string, off: string]>
> = {
  pressed: ["onPressIn", "onPressOut"],
  hover: ["onHoverIn", "onHoverOut"],
  focusVisible: ["onFocus", "onBlur"],
};

/** The press, hover and focus handlers a pressable component takes from its consumer. */
const PRESS_HANDLERS = [
  "onPressIn",
  "onPressOut",
  "onHoverIn",
  "onHoverOut",
  "onFocus",
  "onBlur",
] as const;

/** The name of one of the press, hover and focus handlers. */
export type PressHandlerName = (typeof PRESS_HANDLERS)[number];

/**
 * The consumer's press, hover and focus handlers out of a component's props, for `useBlock`'s `handlers`, which
 * calls each after the hook's own. React Native types them as possibly `null`; a `null` or missing one is left out.
 *
 * @param props The component's props (or what is left of them after its own), as React Native's `Pressable` takes them.
 */
export const pressHandlers = (
  props: Readonly<Partial<Record<PressHandlerName, unknown>>>,
): { [K in PressHandlerName]?: Handler } =>
  Object.fromEntries(
    PRESS_HANDLERS.flatMap((name) =>
      typeof props[name] === "function" ? [[name, props[name] as Handler]] : [],
    ),
  );

/** Every node's states, by node (`ROOT_NODE` or a child's name). */
export type Interaction = Readonly<Record<string, NodeStates>>;

/** The next interaction after `state` of `node` became `on`; the same object when nothing changed, so React skips the render. */
export const setState = (
  previous: Interaction,
  node: string,
  state: StateName,
  on: boolean,
): Interaction =>
  (previous[node]?.[state] === true) === on
    ? previous
    : { ...previous, [node]: { ...previous[node], [state]: on } };

/**
 * The handlers a node needs for `used` states (only those its rules can apply, so a node whose rules wait on
 * no state gets none).
 *
 * @param used The state names the node's rules wait on.
 * @param update Sets one state of the node on or off.
 */
export const handlersFor = (
  used: readonly string[],
  update: (state: StateName, on: boolean) => void,
): Handlers =>
  Object.fromEntries(
    used.flatMap((state) => {
      const names = Object.hasOwn(HANDLER_NAMES, state)
        ? HANDLER_NAMES[state as StateName]
        : undefined;

      return names
        ? [
            [names[0], () => update(state as StateName, true)],
            [names[1], () => update(state as StateName, false)],
          ]
        : [];
    }),
  );

/** `ours` with the consumer's handlers: a name both have calls ours first, then theirs with the event; theirs alone is kept. */
export const withConsumer = (
  ours: Handlers,
  theirs: Readonly<Record<string, Handler | undefined>> = {},
): Handlers => {
  const merged: Record<string, Handler> = { ...ours };

  for (const [name, handler] of Object.entries(theirs)) {
    if (handler) {
      const own = Object.hasOwn(ours, name) ? ours[name] : undefined;

      merged[name] = own
        ? (...args: never[]) => {
            own(...args);
            handler(...args);
          }
        : handler;
    }
  }

  return merged;
};

/**
 * The key of one rendered node in the interaction state, so each copy of a repeated child (a row of a list) has
 * its own hover, press and focus (contract 5.6: a state is true only for the node whose handlers set it). A child
 * given its `position` is keyed by its index (`row#2`); one without is keyed by the order its `childProps` call has
 * among those of the same name in this render (`row~2`), like hook order, so repeated copies are apart with no
 * argument to pass.
 *
 * @param order How many `childProps` calls of this name this render has made before this one.
 */
export const nodeKey = (
  name: string,
  position: { readonly index: number } | undefined,
  order: number,
): string =>
  position === undefined ? `${name}~${order}` : `${name}#${position.index}`;

/** The node name a key was made from (`row#2` and `row~2` are `row`). */
export const nameOf = (key: string): string => key.split(/[#~]/)[0] as string;

/**
 * The interaction without the nodes that went away. An element removed while it is pressed, hovered or
 * focused (a row deleted on press, a filtered list) never gets its out event, so its flag would be shown by
 * whichever node takes its key next. Only what this render shows to be gone is dropped: a positioned key whose
 * index is at or past the count this render gave for its name, and an order key of a name this render called
 * with fewer copies. A name this render did not call at all is kept, since the parent may have re-rendered
 * without the rows (a list that renders its rows itself). The root is always kept.
 *
 * @param rendered The keys the render asked for.
 * @param counts For each child name the render called: how many copies it showed, by the largest `count` of
 * their positions, else by the number of calls.
 * @returns The same object when nothing went away.
 */
export const dropUnrendered = (
  interaction: Interaction,
  rendered: ReadonlySet<string>,
  counts: ReadonlyMap<string, number>,
): Interaction => {
  const kept = Object.entries(interaction).filter(([key]) => {
    const shown = counts.get(nameOf(key));
    const index = Number(key.split(/[#~]/)[1]);

    return (
      rendered.has(key) ||
      shown === undefined ||
      Number.isNaN(index) ||
      index < shown
    );
  });

  return kept.length === Object.keys(interaction).length
    ? interaction
    : Object.fromEntries(kept);
};

/**
 * The interaction without the states a node no longer has handlers for. When the variant that guards a state
 * turns off while the element is pressed, hovered or focused, its out event never comes (the handlers are
 * gone), so the flag would stay true and apply again when the variant came back; this clears it. The same
 * object when nothing is stale.
 *
 * @param neededOf The states a node (by name) has handlers for now.
 */
export const pruneStale = (
  interaction: Interaction,
  neededOf: (name: string) => readonly string[],
): Interaction => {
  let stale = false;
  const pruned: Record<string, NodeStates> = {};

  for (const [key, states] of Object.entries(interaction)) {
    const needed = neededOf(nameOf(key));
    const kept = Object.fromEntries(
      Object.entries(states).filter(
        ([state, on]) => !on || needed.includes(state),
      ),
    );

    stale = stale || Object.keys(kept).length !== Object.keys(states).length;
    pruned[key] = kept;
  }

  return stale ? pruned : interaction;
};
