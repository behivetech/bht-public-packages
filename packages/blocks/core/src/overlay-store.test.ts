import { describe, expect, it, vi } from "vitest";
import {
  createOverlayStore,
  mountHost,
  nextOverlayId,
  placeBeside,
  subscribeToTopHost,
  topHost,
} from "./overlay-store.js";

describe("an overlay host's store", () => {
  it("keeps the entries in the order their portals first showed, and replaces an entry in its place", () => {
    const store = createOverlayStore();

    store.set({ id: 1, node: "toast" });
    store.set({ id: 2, node: "tooltip" });
    store.set({ id: 1, node: "toast again" });
    expect(store.entries().map(({ id, node }) => [id, node])).toEqual([
      [1, "toast again"],
      [2, "tooltip"],
    ]);
  });

  it("tells its listeners about each change, and nothing about a removal of what it does not hold", () => {
    const store = createOverlayStore();
    const listener = vi.fn();
    const stop = store.subscribe(listener);

    store.set({ id: 1, node: "toast" });
    store.remove(7);
    expect(listener).toHaveBeenCalledTimes(1);
    store.remove(1);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(store.entries()).toEqual([]);
    stop();
    store.set({ id: 1, node: "toast" });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("gives the same array until an entry changes, so a reader does not render for nothing", () => {
    const store = createOverlayStore();

    store.set({ id: 1, node: "toast" });
    expect(store.entries()).toBe(store.entries());
  });

  it("gives each portal an id of its own", () => {
    expect(nextOverlayId()).not.toBe(nextOverlayId());
  });
});

describe("the host on top", () => {
  it("is the deepest one, whatever order they mounted in, and the one under it again once that one is gone", () => {
    const app = createOverlayStore();
    const dialog = createOverlayStore();
    const sheet = createOverlayStore();
    const listener = vi.fn();
    const stop = subscribeToTopHost(listener);

    expect(topHost()).toBeUndefined();
    // a sheet inside a dialog, all three mounted in one render: the innermost mounts first
    const unmountSheet = mountHost(sheet, 2);
    const unmountDialog = mountHost(dialog, 1);
    const unmountApp = mountHost(app);

    expect(topHost()).toBe(sheet);
    unmountSheet();
    expect(topHost()).toBe(dialog);
    // taken off twice: nothing happens the second time
    unmountSheet();
    expect(topHost()).toBe(dialog);
    unmountDialog();
    expect(topHost()).toBe(app);
    unmountApp();
    expect(topHost()).toBeUndefined();
    expect(listener).toHaveBeenCalledTimes(6);
    stop();
  });

  it("is the one that mounted last among hosts of one depth", () => {
    const first = createOverlayStore();
    const second = createOverlayStore();
    const unmountFirst = mountHost(first, 1);
    const unmountSecond = mountHost(second, 1);

    expect(topHost()).toBe(second);
    unmountSecond();
    expect(topHost()).toBe(first);
    unmountFirst();
    expect(topHost()).toBeUndefined();
  });
});

describe("placing content beside an anchor", () => {
  const layer = { x: 0, y: 0, width: 390, height: 844 };
  const anchor = { x: 100, y: 200, width: 40, height: 48 };

  it("puts it against the anchor's edge on each side, level with its start edge above and below and with its top beside", () => {
    expect(placeBeside({ ...anchor, side: "top" }, layer)).toEqual({
      position: "absolute",
      start: 100,
      maxWidth: 290,
      bottom: 644,
    });
    expect(placeBeside({ ...anchor, side: "bottom" }, layer)).toEqual({
      position: "absolute",
      start: 100,
      maxWidth: 290,
      top: 248,
    });
    expect(placeBeside({ ...anchor, side: "left" }, layer)).toEqual({
      position: "absolute",
      top: 200,
      end: 290,
      maxWidth: 100,
    });
    expect(placeBeside({ ...anchor, side: "right" }, layer)).toEqual({
      position: "absolute",
      top: 200,
      start: 140,
      maxWidth: 250,
    });
  });

  it("is level with the anchor's end edge when that leaves the content more room", () => {
    // a control in the far corner: from its start edge there are 56 dp to the edge of the screen
    const corner = { ...anchor, x: 334 };

    expect(placeBeside({ ...corner, side: "top" }, layer)).toEqual({
      position: "absolute",
      end: 16,
      maxWidth: 374,
      bottom: 644,
    });
    expect(placeBeside({ ...corner, side: "bottom" }, layer)).toEqual({
      position: "absolute",
      end: 16,
      maxWidth: 374,
      top: 248,
    });
  });

  it("never gives the content less than no room", () => {
    const offScreen = { ...anchor, x: -10 };

    expect(placeBeside({ ...offScreen, side: "left" }, layer)).toEqual({
      position: "absolute",
      top: 200,
      end: 400,
      maxWidth: 0,
    });
  });

  it("takes off where the layer is in the window, for a layer that does not start at its corner", () => {
    const inset = { x: 20, y: 60, width: 350, height: 700 };

    expect(placeBeside({ ...anchor, side: "top" }, inset)).toEqual({
      position: "absolute",
      start: 80,
      maxWidth: 270,
      bottom: 560,
    });
    expect(placeBeside({ ...anchor, side: "left" }, inset)).toEqual({
      position: "absolute",
      top: 140,
      end: 270,
      maxWidth: 80,
    });
  });

  describe("in an app laid out right to left", () => {
    // `start` is the right edge there, and a measured place still counts from the left
    it("is level with the anchor's start edge, which is its right one", () => {
      const nearStart = { ...anchor, x: 250 };

      expect(placeBeside({ ...nearStart, side: "top" }, layer, true)).toEqual({
        position: "absolute",
        start: 100,
        maxWidth: 290,
        bottom: 644,
      });
      // the same anchor as in the first test is in the far half here: level with its end edge, the left one
      expect(placeBeside({ ...anchor, side: "bottom" }, layer, true)).toEqual({
        position: "absolute",
        end: 100,
        maxWidth: 290,
        top: 248,
      });
    });

    it("keeps `left` and `right` the sides that were asked for", () => {
      // to the left of the anchor: the content's right edge 290 dp from the layer's right, its start
      expect(placeBeside({ ...anchor, side: "left" }, layer, true)).toEqual({
        position: "absolute",
        top: 200,
        start: 290,
        maxWidth: 100,
      });
      expect(placeBeside({ ...anchor, side: "right" }, layer, true)).toEqual({
        position: "absolute",
        top: 200,
        end: 140,
        maxWidth: 250,
      });
    });
  });
});
