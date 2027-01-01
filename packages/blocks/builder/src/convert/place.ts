import { asWeb, convertDeclaration, type Declaration } from "./declaration.js";
import type { Expr } from "./expr.js";
import {
  newNode,
  newWebSlot,
  nodeOf,
  put,
  type BlockModel,
  type NodeModel,
  type Outcome,
  type WebSlot,
} from "./model.js";
import {
  ensure,
  entryOf,
  namedSinks,
  unlessKey,
  type NamedKeys,
  type Sinks,
} from "./named-keys.js";
import { overlap } from "./overlap.js";
import type { Match, Placement } from "./selector.js";
import type { WebExpr } from "./value-parse.js";

const repeats = (declarations: readonly Declaration[]): boolean =>
  new Set(declarations.map((declaration) => declaration.prop)).size <
  declarations.length;

const NO_DRIFT = (): void => undefined;

/** Whether a declaration has only a `web` form, which a position (an `nth` entry holds style properties only) cannot take. */
const webOnly = (declaration: Declaration): boolean =>
  convertDeclaration(declaration, NO_DRIFT).kind === "web";

/**
 * Why a rule cannot be written by the converter, or `undefined`: a media query or a container query holds the node's
 * own declarations (universal properties in `media`, the rest in `web`) and the named keys of the node under it (the
 * entry's `states`, `pseudo` and `nth`); a block holds one value of a property, so a fallback (a property written
 * twice) stays in the stylesheet; a child that a state or a position restyles has no form under a query (a media
 * entry's state and `nth` nest no children: a child has its own `media`); and a declaration only the web has, on a
 * position, has none (an `nth` entry holds style properties only).
 */
const refusal = (
  placement: Placement,
  declarations: readonly Declaration[],
  query: boolean,
): string | undefined => {
  let reason: string | undefined;

  if (
    query &&
    (placement.kind === "nested" || placement.kind === "nthNested")
  ) {
    reason =
      "it restyles a child while a state or a position of the node holds, under a media or container query, and the block's state and `nth` entries nest no children there (a child has its own `media` entry, which would not be this selector): write the child's rule on the child, or leave it in the stylesheet";
  } else if (repeats(declarations)) {
    reason =
      "a property is written twice in the rule (a fallback), which a block's definition cannot hold: keep the one value that is meant, or leave the rule in the stylesheet";
  } else if (placement.kind === "nth" && declarations.some(webOnly)) {
    reason =
      "it sets a declaration only the web has on a position, and an `nth` entry holds style properties only (a child it nests has a `web`): the declaration has no named form there";
  }

  return reason;
};

/**
 * Why a state's rule cannot join the state's entry: a state has one `unless`, so a second rule of it under another
 * condition (`:hover` and `:hover:not(:disabled)`) has no named form.
 */
const conflicting = (
  holder: NamedKeys,
  placement: Placement,
): string | undefined => {
  const state =
    placement.kind === "state" || placement.kind === "nested"
      ? placement.state
      : undefined;
  const wanted = unlessKey(
    placement.kind === "state" ? placement.unless : undefined,
  );
  const had =
    state === undefined ? undefined : holder.states.get(state)?.condition;

  return had !== undefined && had !== wanted
    ? "the state is written under two conditions (with and without a `:not(...)`, or with two different ones), and a state has one `unless`"
    : undefined;
};

/**
 * Where one rule's declarations go: the maps they are written into. The `twin` maps are the other side of each (the
 * `web` a universal declaration replaces, the style a `web` one replaces), so a later declaration of a property still
 * wins.
 */
interface Slot {
  readonly match: Match;
  /** The universal properties' map, or `undefined` where everything is written as `web` (a container query's own rule). */
  readonly style: Map<string, Expr> | undefined;
  /** The `web` declarations' map, or `undefined` where there is none (a position). */
  readonly web: Map<string, WebExpr> | undefined;
  readonly styleTwin: Map<string, Expr>;
  readonly webTwin: Map<string, WebExpr>;
  readonly onDrift: (note: string) => void;
  readonly outcomes: Outcome[];
}

/** The condition a rule is under: a media key, a container's prelude, or the condition of an `@media` block of `web` (#866). */
interface Query {
  readonly media: string | undefined;
  /** The prelude of the `@container` block, or the condition of the `@media` block, written whole in `web`. */
  readonly container: string | undefined;
  /** Whether `container` is a `@media (<condition>)` block of `web` and not a `@container` one. */
  readonly webMedia: boolean;
}

/** The media entry or at-rule block of the node that the rule is in, made when first needed, or `undefined` for a rule under no condition. */
const querySlot = (node: NodeModel, query: Query): WebSlot | undefined => {
  let found: WebSlot | undefined;

  if (query.media) {
    found = ensure(node.mediaWeb, query.media, newWebSlot);
  } else if (query.container) {
    found = ensure(
      query.webMedia ? node.webMedia : node.containers,
      query.container,
      newWebSlot,
    );
  }

  return found;
};

/**
 * Where the node's own rule is written: the node's maps, or under a media key the entry's style and the slot's `web`,
 * or under a container query (native has none) the slot's `web` alone, where every declaration is written as `web`.
 */
const ownSinks = (
  node: NodeModel,
  inQuery: WebSlot | undefined,
  media: string | undefined,
): Sinks => {
  let sinks: Sinks = { style: node.style, web: node.web };

  if (inQuery) {
    sinks = {
      style: media ? ensure(node.media, media, () => new Map()) : undefined,
      web: inQuery.decls,
    };
  }

  return sinks;
};

/** The `web` the rule keeps its web-only declarations in, which every placement that reaches here has. */
const webOf = (slot: Slot): Map<string, WebExpr> => {
  if (!slot.web) {
    throw new Error(
      `no web entry for a ${slot.match.placement.kind} rule: it should have been refused`,
    );
  }

  return slot.web;
};

/** Whether a `web` declaration that may set the same thing (a family, a shorthand and its longhand, a logical size and its physical twin) is already written where the rule goes: a later declaration must follow it. */
const followsWeb = (slot: Slot, declaration: Declaration): boolean =>
  [...(slot.web?.keys() ?? [])].some((key) => overlap(key, declaration.prop));

/** The note for a universal declaration that went to `web` to keep its order after one of its family. */
const kept = (slot: Slot, declaration: Declaration): void => {
  slot.outcomes.push({
    declaration,
    reason:
      "it follows a web declaration of the same family and keeps its order",
  });
};

/** Places one declaration of a rule. */
const placeOne = (slot: Slot, declaration: Declaration): void => {
  const converted = convertDeclaration(declaration, slot.onDrift);
  const web = asWeb(declaration, slot.onDrift);

  if (!slot.style) {
    // a container query is written whole in `web`: native has none
    put(webOf(slot), slot.styleTwin, web.key, web.value);
  } else if (converted.kind === "style" && followsWeb(slot, declaration)) {
    // an entry's `web` is written after its style properties, so a universal declaration that follows a `web` one of
    // its family (or sets the same property) goes in `web` too, as it does for the node itself
    put(webOf(slot), slot.style, web.key, web.value);
    kept(slot, declaration);
  } else if (converted.kind === "style") {
    converted.entries.forEach(([key, value]) =>
      put(slot.style as Map<string, Expr>, slot.webTwin, key, value),
    );
  } else {
    // a web-only declaration (an animation that stops, `grid-template-areas` at a breakpoint, a cursor)
    put(webOf(slot), slot.style, converted.key, converted.value);
    if (converted.reason) {
      slot.outcomes.push({ declaration, reason: converted.reason });
    }
  }
};

/**
 * Puts the declarations of one rule where the block keeps them, and returns what was left out or moved:
 * `refused` when the rule cannot be written at all, and `outcomes` for the properties the block can say that
 * went to `web`. A property written twice in one rule (`height: 100vh; height: 100dvh`) is refused: a block holds one
 * value of a property.
 */
export const place = (
  model: BlockModel,
  match: Match,
  declarations: readonly Declaration[],
  query: { media?: string; container?: string; webMedia?: string },
  onDrift: (note: string) => void,
): { refused?: string; outcomes: Outcome[] } => {
  const { placement } = match;
  const { media, webMedia } = query;
  const container = query.container ?? webMedia;
  const refused = refusal(placement, declarations, Boolean(media || container));
  const outcomes: Outcome[] = [];

  if (refused) {
    return { refused, outcomes };
  }
  const node = nodeOf(model, match.target);
  const inQuery = querySlot(node, {
    media,
    container,
    webMedia: query.container === undefined && webMedia !== undefined,
  });
  // the named keys of a rule under a condition are the ones of its media entry or at-rule block
  const holder: NamedKeys = inQuery ?? node;
  const clash = conflicting(holder, placement);

  if (clash) {
    return { refused: clash, outcomes };
  }
  if (placement.kind === "state" || placement.kind === "nested") {
    const entry = entryOf(holder, placement.state);

    // a modifier the stylesheet only excludes (`:not(.Root--busy)`) is still a variant of the block: `unless` names
    // only variants it has
    if (placement.kind === "state") {
      (placement.unless?.variants ?? []).forEach((variant) =>
        ensure(model.variants, variant, () => ({
          node: newNode(),
          children: new Map<string, NodeModel>(),
        })),
      );
    }

    if (entry.condition === undefined) {
      entry.condition = unlessKey(
        placement.kind === "state" ? placement.unless : undefined,
      );
      if (placement.kind === "state" && placement.unless) {
        entry.unless = placement.unless;
      }
    }
  }
  if (placement.kind === "nested" || placement.kind === "nthNested") {
    // the child a state or a position restyles is declared at the top, or the block does not build
    ensure(model.children, placement.child, newNode);
  }
  const sinks = namedSinks(holder, placement) ?? ownSinks(node, inQuery, media);
  const slot: Slot = {
    match,
    style: sinks.style,
    web: sinks.web,
    styleTwin: sinks.style ?? new Map(),
    webTwin: sinks.web ?? new Map(),
    onDrift,
    outcomes,
  };

  declarations.forEach((declaration) => placeOne(slot, declaration));

  return { outcomes };
};
