import type { Expr } from "./expr.js";
import type { Placement, Unless } from "./selector.js";
import type { WebExpr } from "./value-parse.js";

/** A pseudo-element of a node or of a state: its properties, and the declarations only the web has (`content`). */
export interface PseudoModel {
  readonly style: Map<string, Expr>;
  readonly web: Map<string, WebExpr>;
}

/** An empty pseudo-element. */
export const newPseudo = (): PseudoModel => ({
  style: new Map(),
  web: new Map(),
});

/** A child a state or an `nth` entry restyles (`states.hover.children.label`, `nth.last.children.cell`): its properties, its `web` and its pseudo-elements. */
export interface NestedChild extends PseudoModel {
  readonly pseudo: Map<string, PseudoModel>;
}

/** An empty restyled child. */
export const newNestedChild = (): NestedChild => ({
  ...newPseudo(),
  pseudo: new Map(),
});

/** A state of the root, a modifier or a child: its own properties, the children it restyles, its `web`, its pseudo-elements and what it does not apply under. */
export interface Entry {
  readonly style: Map<string, Expr>;
  readonly children: Map<string, NestedChild>;
  readonly web: Map<string, WebExpr>;
  readonly pseudo: Map<string, PseudoModel>;
  /** The `:not(...)` the state's rules carry, set by the first rule of the state: every other rule of it must carry the same. */
  unless: Unless | undefined;
  /** `unlessKey` of the first rule that reached the state, `undefined` before any: a later rule must carry the same. */
  condition: string | undefined;
}

/** An empty state entry. */
export const newEntry = (): Entry => ({
  style: new Map(),
  children: new Map(),
  web: new Map(),
  pseudo: new Map(),
  unless: undefined,
  condition: undefined,
});

/** The condition of a state entry as one string: `""` when it has none, so two rules of a state compare. */
export const unlessKey = (unless: Unless | undefined): string =>
  unless ? `${unless.states.join(",")}|${unless.variants.join(",")}` : "";

/** An `nth` entry: its own properties and the children it restyles while the node holds that position. */
export interface NthModel {
  readonly style: Map<string, Expr>;
  readonly children: Map<string, NestedChild>;
}

/** An empty `nth` entry. */
export const newNth = (): NthModel => ({
  style: new Map(),
  children: new Map(),
});

/** The named keys a node holds, and a media entry or an at-rule block of its `web` holds under its condition (contract 984, section 5). */
export interface NamedKeys {
  readonly states: Map<string, Entry>;
  /** The node's own pseudo-elements. */
  readonly pseudo: Map<string, PseudoModel>;
  readonly nth: Map<string, NthModel>;
}

/** A holder with no named key yet. */
export const newNamed = (): NamedKeys => ({
  states: new Map(),
  pseudo: new Map(),
  nth: new Map(),
});

/** The value under `key`, made with `make` and kept when first asked for. */
export const ensure = <V>(
  map: Map<string, V>,
  key: string,
  make: () => V,
): V => {
  const found = map.get(key) ?? make();

  map.set(key, found);

  return found;
};

/** The state entry a rule of a state asks for, made when first met. */
export const entryOf = (holder: NamedKeys, state: string): Entry =>
  ensure(holder.states, state, newEntry);

/** Where a rule's declarations go: the map of the universal properties (when the target has one) and the map of its `web`. */
export interface Sinks {
  readonly style: Map<string, Expr> | undefined;
  readonly web: Map<string, WebExpr> | undefined;
}

/**
 * The maps the rules of a named key (a state, a pseudo-element, a position, a state's or a position's child) write
 * into, on `holder`: a node, or the media entry or at-rule block that holds its named keys under a condition. A
 * position has no `web` (an `nth` entry holds style properties only), so a declaration only the web has stays in the
 * stylesheet; a state's or a position's child has both. `undefined` for the node's own rule, which the caller places.
 */
export const namedSinks = (
  holder: NamedKeys,
  placement: Placement,
): Sinks | undefined => {
  let sinks: Sinks | undefined;

  if (placement.kind === "state") {
    const entry = entryOf(holder, placement.state);
    const target = placement.pseudo
      ? ensure(entry.pseudo, placement.pseudo, newPseudo)
      : entry;

    sinks = { style: target.style, web: target.web };
  } else if (placement.kind === "pseudo") {
    const pseudo = ensure(holder.pseudo, placement.pseudo, newPseudo);

    sinks = { style: pseudo.style, web: pseudo.web };
  } else if (placement.kind === "nth") {
    sinks = {
      style: ensure(holder.nth, placement.nth, newNth).style,
      web: undefined,
    };
  } else if (placement.kind === "nested" || placement.kind === "nthNested") {
    const children =
      placement.kind === "nested"
        ? entryOf(holder, placement.state).children
        : ensure(holder.nth, placement.nth, newNth).children;
    const child = ensure(children, placement.child, newNestedChild);
    const target = placement.pseudo
      ? ensure(child.pseudo, placement.pseudo, newPseudo)
      : child;

    sinks = { style: target.style, web: target.web };
  }

  return sinks;
};

/** Whether any pseudo-element of the map has a property or a `web` declaration to write. */
export const pseudoFilled = (map: ReadonlyMap<string, PseudoModel>): boolean =>
  [...map.values()].some((pseudo) => pseudo.style.size + pseudo.web.size > 0);
