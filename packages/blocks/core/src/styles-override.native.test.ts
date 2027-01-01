import { afterEach, describe, expect, it, vi } from "vitest";
import { nativeCard } from "./__fixtures__/native-card.js";
import { createNativeBlock } from "./native-runtime.js";
import { resolveBlock } from "./resolve-block.native.js";
import type { NativePayload } from "./native-types.js";
import type { Block } from "./types.js";

type OverrideBlock = Block<
  "Brand",
  {
    children: { body: object };
    variants: { paddingSm: object };
  }
>;

/** What the builder writes for a consumer's override of the card: a body, and the body under one shared variant. */
const override = createNativeBlock<OverrideBlock>("Brand", {
  structure: {
    children: { body: {} },
    variants: { paddingSm: { children: { body: {} } } },
  },
  sheets: {
    light: {
      "root~text": { color: "brand" },
      root: { margin: 1 },
      __body: { color: "red" },
      "--paddingSm__body": { padding: 99 },
    },
    dark: {
      "root~text": { color: "brand-dark" },
      root: { margin: 1 },
      __body: { color: "pink" },
      "--paddingSm__body": { padding: 99 },
    },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      body: [
        { key: "root~text" },
        { key: "__body" },
        { key: "--paddingSm__body", when: { variant: "paddingSm" } },
      ],
    },
  },
} satisfies NativePayload<OverrideBlock>);

afterEach(() => vi.restoreAllMocks());

describe("the styles override on native", () => {
  it("passes the override root's inherited text to a child the override does not declare", () => {
    const { child } = resolveBlock(nativeCard, {}, { styles: override });

    expect(child("header").style).toEqual([
      { color: "#1b1b1b" },
      { color: "brand" },
      { display: "flex", flexDirection: "row" },
    ]);
  });

  it("ranks inherited text below a child's own entries, so a child's own declaration still wins", () => {
    const { child } = resolveBlock(nativeCard, {}, { styles: override });
    const style = child("body").style;

    // target twin, override twin, then the target's own entry, then the override's own entry
    expect(style).toEqual([
      { color: "#1b1b1b" },
      { color: "brand" },
      { padding: 0 },
      { color: "red" },
    ]);
  });

  it("skips a block of the target's own name, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { root, child } = resolveBlock(
      nativeCard,
      {},
      { styles: nativeCard },
    );

    expect(root.style).toEqual(resolveBlock(nativeCard, {}).root.style);
    expect(child("body").style).toEqual(
      resolveBlock(nativeCard, {}).child("body").style,
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("same name as its styles"),
    );
  });

  it("puts the override's entries after the block's own on a child it declares", () => {
    const { child } = resolveBlock(
      nativeCard,
      { paddingSm: true },
      { styles: override },
    );

    expect(child("body").style).toEqual([
      { color: "#1b1b1b" },
      { color: "brand" },
      { padding: 0 },
      { padding: 12 },
      { color: "red" },
      { padding: 99 },
    ]);
  });

  it("puts the override's root entry after the root's own", () => {
    const { root } = resolveBlock(nativeCard, {}, { styles: override });

    expect(root.style).toEqual([{ borderWidth: 1 }, { margin: 1 }]);
  });

  it("reads the override's sheet for the scheme in use", () => {
    const { child } = resolveBlock(
      nativeCard,
      {},
      { styles: override, scheme: "dark" },
    );

    expect(child("body").style.at(-1)).toEqual({ color: "pink" });
    expect(child("body").style).toContainEqual({ color: "brand-dark" });
  });

  it("skips an override variant that is off", () => {
    const { child } = resolveBlock(
      nativeCard,
      { interactive: true },
      { styles: override },
    );

    expect(child("body").style).not.toContainEqual({ padding: 99 });
  });
});
