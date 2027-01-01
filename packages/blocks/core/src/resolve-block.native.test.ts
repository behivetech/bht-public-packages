import { afterEach, describe, expect, it, vi } from "vitest";
import { defineBlock } from "./define-block.js";
import { nativeCard } from "./__fixtures__/native-card.js";
import { nativeList } from "./__fixtures__/native-list.js";
import { createNativeBlock } from "./native-runtime.js";
import type { NativePayload } from "./native-types.js";
import type { Block } from "./types.js";
import {
  ROOT_NODE,
  resolveBlock,
  statesNeeded,
} from "./resolve-block.native.js";

afterEach(() => vi.restoreAllMocks());

describe("resolveBlock on native", () => {
  it("returns a child's base style followed by its style under each variant that restyles it", () => {
    const { child } = resolveBlock(nativeCard, { paddingSm: true });
    const { style } = child("body");

    expect(style).toEqual([
      { color: "#1b1b1b" },
      { padding: 0 },
      { padding: 12 },
    ]);
  });

  it("follows the order of the block's variants, not the order of the call", () => {
    const first = resolveBlock(nativeCard, {
      paddingMd: true,
      interactive: true,
    });
    const second = resolveBlock(nativeCard, {
      interactive: true,
      paddingMd: true,
    });

    expect(first.child("body").style).toEqual(second.child("body").style);
    expect(first.child("body").style).toEqual([
      { color: "#1b1b1b" },
      { padding: 0 },
      { alignItems: "center" },
      { padding: 20 },
    ]);
  });

  it("returns the root's hitSlop as a prop, and none on a child", () => {
    const { root, child } = resolveBlock(nativeCard, {});

    expect(root.hitSlop).toBe(6);
    expect(child("body")).not.toHaveProperty("hitSlop");
  });

  it("adds nothing for a variant that is off or not given", () => {
    const { root, child } = resolveBlock(nativeCard, {
      interactive: false,
      paddingSm: undefined,
    });

    expect(root.style).toEqual([{ borderWidth: 1 }]);
    expect(child("body").style).toEqual([{ color: "#1b1b1b" }, { padding: 0 }]);
  });

  it("puts the root's text twin ahead of a child's own style, including a variant's twin", () => {
    const { child } = resolveBlock(nativeCard, { raised: true });

    expect(child("header").style).toEqual([
      { color: "#1b1b1b" },
      { color: "#000000" },
      { display: "flex", flexDirection: "row" },
    ]);
  });

  it("reads the sheet of the scheme it is given", () => {
    const { child } = resolveBlock(nativeCard, {}, { scheme: "dark" });

    expect(child("header").style[0]).toEqual({ color: "#e2e2e2" });
  });

  it("shares an entry that reads no color token between the schemes", () => {
    const light = resolveBlock(nativeCard, {}, { scheme: "light" });
    const dark = resolveBlock(nativeCard, {}, { scheme: "dark" });

    expect(light.child("header").style[1]).toBe(dark.child("header").style[1]);
  });

  it("applies a rule that waits on a state only while the state holds, and only for the node whose state it is", () => {
    const idle = resolveBlock(nativeCard, { interactive: true });
    const pressed = resolveBlock(nativeCard, { interactive: true });

    expect(idle.child("body").style).not.toContainEqual({ opacity: 0.88 });
    expect(
      pressed.child("body", { states: { pressed: true } }).style,
    ).toContainEqual({ opacity: 0.88 });
    // a root's states do not restyle its children (contract 5.6)
    expect(
      resolveBlock(
        nativeCard,
        { interactive: true },
        {
          states: { pressed: true },
        },
      ).child("body").style,
    ).not.toContainEqual({ opacity: 0.88 });
  });

  it("skips a state rule of a variant that is off", () => {
    const { child } = resolveBlock(nativeCard, {});

    expect(
      child("body", { states: { pressed: true } }).style,
    ).not.toContainEqual({ opacity: 0.88 });
  });

  it("warns, and skips it, for a variant the block does not declare", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    // @ts-expect-error "nope" is not a variant, which is what the warning is for
    const { root } = resolveBlock(nativeCard, { nope: true });

    expect(root.style).toEqual([{ borderWidth: 1 }]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('no variant "nope"'),
    );
  });

  it("returns an empty style and warns for a block the builder did not write", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const source = defineBlock("BHT__Source", {
      opacity: 1,
      children: { label: {} },
    });
    const { root, child } = resolveBlock(source, {});

    expect(root.style).toEqual([]);
    expect(child("label").style).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("no native styles"),
    );
  });
});

describe("states, nth and media on native", () => {
  it("adds a state's entry after the base while the state holds, for the root's own state", () => {
    expect(resolveBlock(nativeList, {}).root.style).toEqual([{ gap: 0 }]);
    expect(
      resolveBlock(nativeList, {}, { states: { hover: true } }).root.style,
    ).toEqual([{ gap: 0 }, { opacity: 0.9 }]);
  });

  it("matches the root's nth rule by the position it is given, and not without one", () => {
    expect(
      resolveBlock(nativeList, {}, { position: { index: 0, count: 2 } }).root
        .style,
    ).toEqual([{ gap: 0 }, { marginTop: 0 }]);
    expect(
      resolveBlock(nativeList, {}, { position: { index: 1, count: 2 } }).root
        .style,
    ).toEqual([{ gap: 0 }]);
    expect(resolveBlock(nativeList, {}).root.style).toEqual([{ gap: 0 }]);
  });

  it("applies a variant's state only with the variant on", () => {
    expect(
      resolveBlock(nativeList, {}, { states: { pressed: true } }).root.style,
    ).toEqual([{ gap: 0 }]);
    expect(
      resolveBlock(nativeList, { dense: true }, { states: { pressed: true } })
        .root.style,
    ).toEqual([{ gap: 0 }, { opacity: 0.5 }]);
  });

  it.each([
    [0, 3, ["odd"]],
    [1, 3, ["notFirst"]],
    [2, 3, ["notFirst", "last", "odd"]],
    [0, 1, ["last", "odd"]],
  ])(
    "matches the nth rules of a row at index %i of %i, counting from 0 as the web counts from 1",
    (index, count, expected) => {
      const style = resolveBlock(nativeList, {}).child("row", {
        position: { index, count },
      }).style;
      const keyOf: Record<string, object> = {
        notFirst: { borderTopWidth: 1 },
        last: { marginBottom: 0 },
        odd: { backgroundColor: "#eeeeee" },
      };
      const matched = Object.keys(keyOf).filter((name) =>
        style.some(
          (entry) => JSON.stringify(entry) === JSON.stringify(keyOf[name]),
        ),
      );

      expect(matched).toEqual(expected);
    },
  );

  it("matches no nth rule without a position, and warns in development for a child", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const style = resolveBlock(nativeList, {}).child("row" as never).style;

    expect(style).toEqual([{ paddingTop: 8 }]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('child "row" has nth rules'),
    );
  });

  it("applies a breakpoint once the window is as wide as its rem times 16, narrowest first", () => {
    const padding = (width: number) =>
      resolveBlock(nativeList, {}, { width }).root.style;

    expect(padding(767)).toEqual([{ gap: 0 }]);
    expect(padding(768)).toEqual([{ gap: 0 }, { padding: 24 }]);
    expect(padding(1023)).toEqual([{ gap: 0 }, { padding: 24 }]);
    expect(padding(1024)).toEqual([
      { gap: 0 },
      { padding: 24 },
      { padding: 32 },
    ]);
  });

  it("applies reduced motion only while it is on", () => {
    const off = resolveBlock(nativeList, {}).child("row", {
      position: { index: 0, count: 1 },
    });
    const on = resolveBlock(nativeList, {}, { reducedMotion: true }).child(
      "row",
      { position: { index: 0, count: 1 } },
    );

    expect(off.style).not.toContainEqual({ opacity: 1 });
    expect(on.style).toContainEqual({ opacity: 1 });
  });

  it("restyles a child while the root's state holds, and not while the child's own does", () => {
    const idle = resolveBlock(nativeList, {}).child("label");
    const rootHover = resolveBlock(
      nativeList,
      {},
      { states: { hover: true } },
    ).child("label");
    const ownHover = resolveBlock(nativeList, {}).child("label", {
      states: { hover: true },
    });

    expect(idle.style).toEqual([{ fontSize: 14 }]);
    expect(rootHover.style).toEqual([{ fontSize: 14 }, { opacity: 0.6 }]);
    expect(ownHover.style).toEqual([{ fontSize: 14 }]);
  });

  it("returns the ::placeholder and ::selection colors as props, not styles", () => {
    const label = resolveBlock(nativeList, {}).child("label");

    expect(label.placeholderTextColor).toBe("#999999");
    expect(label.selectionColor).toBe("#3366ff");
    expect(label.style).not.toContainEqual({ color: "#999999" });
    expect(resolveBlock(nativeList, {}).root).not.toHaveProperty(
      "placeholderTextColor",
    );
  });

  it("names the states a node needs handlers for: its own, and for the root those a child waits on", () => {
    expect(statesNeeded(nativeList, {}, ROOT_NODE).sort()).toEqual(["hover"]);
    expect(statesNeeded(nativeList, { dense: true }, ROOT_NODE).sort()).toEqual(
      ["hover", "pressed"],
    );
    expect(statesNeeded(nativeList, {}, "label")).toEqual([]);
    expect(statesNeeded(nativeList, {}, "row").sort()).toEqual([
      "focusVisible",
      "hover",
    ]);
  });
});

describe("maxSm on native (#580)", () => {
  const phone = createNativeBlock<Block<"BHT__Phone", object>>("BHT__Phone", {
    structure: { children: {}, variants: {} },
    sheets: {
      light: {
        root: { gap: 0 },
        "root@maxSm": { gap: 4 },
        "root@md": { gap: 8 },
      },
      dark: {
        root: { gap: 0 },
        "root@maxSm": { gap: 4 },
        "root@md": { gap: 8 },
      },
    },
    plan: {
      root: [
        { key: "root" },
        { key: "root@maxSm", when: { media: "maxSm" } },
        { key: "root@md", when: { media: "md" } },
      ],
      children: {},
    },
  } satisfies NativePayload<Block<"BHT__Phone", object>>);

  it("holds while the window is narrower than the sm breakpoint, and no longer from it", () => {
    const style = (width: number) =>
      resolveBlock(phone, {}, { width }).root.style;

    expect(style(0)).toEqual([{ gap: 0 }, { gap: 4 }]);
    expect(style(639)).toEqual([{ gap: 0 }, { gap: 4 }]);
    expect(style(640)).toEqual([{ gap: 0 }]);
    expect(style(768)).toEqual([{ gap: 0 }, { gap: 8 }]);
  });
});
