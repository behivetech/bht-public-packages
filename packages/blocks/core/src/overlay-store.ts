import type { ReactNode } from "react";

/*
 * What an overlay host keeps: the content its portals handed it, and which host is on top. No React and no
 * React Native here, so the bookkeeping is tested on its own; `overlay.native.ts` renders it.
 */

/** A place in the window, in dp, as `measureInWindow` reports it. */
export interface OverlayRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The sides of an anchor content can sit on. */
export type OverlaySide = "top" | "right" | "bottom" | "left";

/**
 * Where anchored content sits: beside this place in the window, on `side`. Above and below, it is level with
 * the place's start edge, or with its end edge when that leaves it more room; beside, with the place's top.
 */
export interface OverlayAnchor extends OverlayRect {
  readonly side: OverlaySide;
}

/** One piece of content a portal handed to a host. */
export interface OverlayEntry {
  /** The portal's own id: a portal that renders again replaces its entry. */
  readonly id: number;
  readonly node: ReactNode;
  /** What the content sits beside; without it the content fills the layer. */
  readonly anchor?: OverlayAnchor;
}

/** The content of one host, with the subscription its layer reads it through. */
export interface OverlayStore {
  readonly subscribe: (listener: () => void) => () => void;
  /** The entries in the order their portals first showed, the same array until one changes. */
  readonly entries: () => readonly OverlayEntry[];
  /** Adds the entry, or replaces the one of the same id in its place. */
  readonly set: (entry: OverlayEntry) => void;
  readonly remove: (id: number) => void;
}

/** A set of listeners and the function that calls them all. */
const createListeners = () => {
  const listeners = new Set<() => void>();

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    notify: () => {
      listeners.forEach((listener) => listener());
    },
  };
};

/** The store of one host: empty until a portal hands it content. */
export const createOverlayStore = (): OverlayStore => {
  const { subscribe, notify } = createListeners();
  let entries: readonly OverlayEntry[] = [];

  return {
    subscribe,
    entries: () => entries,
    set: (entry) => {
      entries = entries.some(({ id }) => id === entry.id)
        ? entries.map((current) => (current.id === entry.id ? entry : current))
        : [...entries, entry];
      notify();
    },
    remove: (id) => {
      if (entries.some((entry) => entry.id === id)) {
        entries = entries.filter((entry) => entry.id !== id);
        notify();
      }
    },
  };
};

/** A host that is mounted, and how many windows deep it is: 0 in the app's own window. */
interface MountedHost {
  readonly store: OverlayStore;
  readonly depth: number;
}

/*
 * The hosts that are mounted, in the order they mounted. React Native shows a `Modal` in a window of its own
 * above the app, and a `Modal` opened from inside another above that one, so the host on top is the deepest
 * one, and among hosts of one depth the one that mounted last. That is where an overlay is drawn: over
 * everything the person can see and reach, wherever the component that shows it is mounted.
 */
const mounted: MountedHost[] = [];
const hosts = createListeners();

/** Tells a listener when the host on top changes. */
export const subscribeToTopHost = hosts.subscribe;

/** The host of the window on top, or `undefined` while no host is mounted. */
export const topHost = (): OverlayStore | undefined =>
  mounted.reduce<MountedHost | undefined>(
    (top, host) => (top && top.depth > host.depth ? top : host),
    undefined,
  )?.store;

/**
 * Records a host as mounted.
 *
 * @param store The host's store.
 * @param depth How many windows deep the host is: 0 in the app's own window, one more inside each `Modal`.
 * @returns What takes it off again.
 */
export const mountHost = (store: OverlayStore, depth = 0): (() => void) => {
  const host = { store, depth };

  mounted.push(host);
  hosts.notify();

  return () => {
    const index = mounted.indexOf(host);

    if (index >= 0) {
      mounted.splice(index, 1);
      hosts.notify();
    }
  };
};

let lastId = 0;

/** An id for one portal, for the life of the app. */
export const nextOverlayId = (): number => {
  lastId += 1;

  return lastId;
};

/** Some of the offsets and limits of a placed view, in dp. */
type Offsets = Readonly<Record<string, number>>;

/** The room there is for content, which is never less than none. */
const room = (width: number): number => Math.max(width, 0);

/**
 * The style that places anchored content in a layer, in the layer's own coordinates (both places are the
 * window's, so the layer's is taken off). The gap between the anchor and the content is the content's own
 * margin.
 *
 * Above and below, the content is level with the anchor's start edge, or with its end edge when that leaves it
 * more room (an anchor in the far half of the layer). Beside, it is level with the anchor's top. Either way it
 * is no wider than the room from there to the layer's edge, so a long text wraps before it leaves the screen.
 *
 * The offsets along the row are written as `start` and `end`, never `left` and `right`: React Native reads
 * `left` as the start edge, which is the right one in a right-to-left app, while a measured place always
 * counts from the left. `side` stays the side that was asked for: `left` is the left of the anchor in both
 * directions, as on the web.
 *
 * @param anchor Where the content sits, in the window.
 * @param layer Where the layer is, in the window.
 * @param rightToLeft Whether the app is laid out right to left (`I18nManager.isRTL`).
 */
export const placeBeside = (
  anchor: OverlayAnchor,
  layer: OverlayRect,
  rightToLeft = false,
): Readonly<Record<string, number | string>> => {
  const top = anchor.y - layer.y;
  // how far the anchor is inside the layer, from the left and from the right
  const left = anchor.x - layer.x;
  const right = layer.width - left - anchor.width;
  // the same two as the layout names them
  const start = rightToLeft ? right : left;
  const end = rightToLeft ? left : right;
  const level: Offsets =
    start <= end
      ? { start, maxWidth: room(layer.width - start) }
      : { end, maxWidth: room(layer.width - end) };
  // beside the anchor: the content's far edge against the anchor's near one, in the room on that side
  const before: Offsets = { end: layer.width - start, maxWidth: room(start) };
  const after: Offsets = { start: layer.width - end, maxWidth: room(end) };
  const sides: Record<OverlaySide, Offsets> = {
    top: { ...level, bottom: layer.height - top },
    bottom: { ...level, top: top + anchor.height },
    left: { top, ...(rightToLeft ? after : before) },
    right: { top, ...(rightToLeft ? before : after) },
  };

  return { position: "absolute", ...sides[anchor.side] };
};
