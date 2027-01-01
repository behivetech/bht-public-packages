// @vitest-environment jsdom
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { generatedBrand } from "./__fixtures__/generated-brand.js";
import { nativeChip } from "./__fixtures__/native-brand-block.js";
import { nativeCard } from "./__fixtures__/native-card.js";
import { setDeviceScheme } from "./__fixtures__/react-native.js";
import { BlockSchemeProvider } from "./block-scheme.js";
import { createNativeBlock } from "./native-runtime.js";
import { resolveBlock } from "./resolve-block.native.js";
import type { NativeBrand, NativePayload } from "./native-types.js";
import { useBlock } from "./use-block.native.js";
import type { Block } from "./types.js";

afterEach(() => {
  setDeviceScheme("light");
  vi.restoreAllMocks();
});

/** A brand that gives a few roles and an accent a color of their own, in each scheme. */
const brand: NativeBrand = {
  brand: "behive",
  colors: {
    light: {
      "md-sys-color-primary": "#111111",
      "md-sys-color-on-primary": "#333333",
      "md-sys-color-on-surface-variant": "#555555",
      "brand-red-vivid": "#aa0000",
    },
    dark: {
      "md-sys-color-primary": "#222222",
      "md-sys-color-on-primary": "#444444",
      "md-sys-color-on-surface-variant": "#666666",
      "brand-red-vivid": "#bb0000",
    },
  },
};

const within =
  (props: { scheme?: "light" | "dark"; brand?: NativeBrand | null }) =>
  ({ children }: { children?: ReactNode }) =>
    createElement(BlockSchemeProvider, props, children);

/** The chip's root, label, field and mark props, rendered under a provider (or none). */
const chip = (
  wrapper?: ReturnType<typeof within>,
  variants: { accent?: boolean } = {},
) =>
  renderHook(
    () => {
      const [root, child] = useBlock(nativeChip, variants);

      return {
        root,
        label: child("label"),
        field: child("field"),
        mark: child("mark"),
      };
    },
    { wrapper },
  ).result.current;

describe("a brand's colors on native", () => {
  it("colors each node of a block in the brand's color of the token it read, in the scheme in use", () => {
    const dark = chip(within({ scheme: "dark", brand }));
    const light = chip(within({ scheme: "light", brand }));

    expect(dark.root.style).toEqual([
      { backgroundColor: "#222222", borderTopColor: "transparent", padding: 8 },
    ]);
    expect(dark.label.style).toContainEqual({ color: "#444444" });
    expect(light.root.style[0]).toMatchObject({ backgroundColor: "#111111" });
    expect(light.label.style).toContainEqual({ color: "#333333" });
  });

  it("colors the placeholder prop, and a variant's entry", () => {
    const dark = chip(within({ scheme: "dark", brand }), { accent: true });

    expect(dark.field.placeholderTextColor).toBe("#666666");
    expect(dark.root.style).toContainEqual({ backgroundColor: "#222222" });
  });

  it("leaves a color of an entry that reads no token, and a token the brand does not give", () => {
    const partial: NativeBrand = {
      colors: {
        light: { "md-sys-color-primary": "#111111" },
        dark: { "md-sys-color-primary": "#222222" },
      },
    };
    const lit = chip(within({ scheme: "light", brand: partial }));

    // the literal white in `__field` is the same object in both schemes, so it reads no token
    expect(lit.field.style).toContainEqual({ padding: 4, color: "#ffffff" });
    expect(lit.label.style).toContainEqual({
      color: "#ffffff",
    });
    expect(lit.root.style[0]).toMatchObject({ backgroundColor: "#111111" });
  });

  it("reads a brand accent by the token the builder recorded, not by value", () => {
    const dark = chip(within({ scheme: "dark", brand }));

    expect(dark.mark.style).toEqual([{ backgroundColor: "#bb0000" }]);
    // the root reads the same fallback color and is the brand's primary, not its accent
    expect(dark.root.style[0]).toMatchObject({ backgroundColor: "#222222" });
  });

  it("falls back to the role the accent's fallback was when the brand has no such accent", () => {
    const noAccent: NativeBrand = {
      colors: {
        light: { "md-sys-color-primary": "#111111" },
        dark: { "md-sys-color-primary": "#222222" },
      },
    };

    expect(
      chip(within({ scheme: "dark", brand: noAccent })).mark.style,
    ).toEqual([{ backgroundColor: "#222222" }]);
  });

  it("follows the device's scheme when the provider forces none", () => {
    setDeviceScheme("dark");
    const result = chip(within({ brand }));

    expect(result.root.style[0]).toMatchObject({ backgroundColor: "#222222" });
  });

  it("gives the same styles as a block with no provider when no brand is given", () => {
    const plain = chip();
    const forced = chip(within({ scheme: "light" }));
    const emptied = chip(within({ scheme: "light", brand: null }));
    const expected = resolveBlock(nativeChip, {}, { scheme: "light" });

    expect(forced.root.style).toEqual(expected.root.style);
    expect(emptied.root.style).toEqual(expected.root.style);
    expect(plain.root.style[0]).toBe(expected.root.style[0]);
    expect(plain.mark.style[0]).toBe(expected.child("mark").style[0]);
  });

  it("is inherited by a nested provider that gives only a scheme, and taken off by brand null", () => {
    const outer = ({ children }: { children?: ReactNode }) =>
      createElement(
        BlockSchemeProvider,
        { scheme: "light", brand },
        createElement(BlockSchemeProvider, { scheme: "dark" }, children),
      );
    const off = ({ children }: { children?: ReactNode }) =>
      createElement(
        BlockSchemeProvider,
        { scheme: "dark", brand },
        createElement(BlockSchemeProvider, { brand: null }, children),
      );

    expect(chip(outer).root.style[0]).toMatchObject({
      backgroundColor: "#222222",
    });
    expect(chip(off).root.style[0]).toMatchObject({
      backgroundColor: "#cebdfe",
    });
  });

  it("recolors an override block's entries too, by the tokens it records", () => {
    type Override = Block<
      "Mine",
      { children: { body: object }; variants: { plain: object } }
    >;
    const mine = createNativeBlock<Override>("Mine", {
      structure: { children: { body: {} }, variants: { plain: {} } },
      sheets: {
        light: { __body: { color: "#ffffff" } },
        dark: { __body: { color: "#35275d" } },
      },
      plan: { root: [], children: { body: [{ key: "__body" }] } },
      tokens: { __body: { color: "md-sys-color-on-primary" } },
    } satisfies NativePayload<Override>);
    const { child } = resolveBlock(
      nativeCard,
      {},
      { scheme: "dark", brand, styles: mine as never },
    );

    expect(child("body").style).toContainEqual({ color: "#444444" });
  });

  it("leaves a module that records no tokens as it is, with a brand given", () => {
    type Old = Block<
      "Old",
      { children: { box: object }; variants: { x: object } }
    >;
    const old = createNativeBlock<Old>("Old", {
      structure: { children: { box: {} }, variants: { x: {} } },
      sheets: {
        light: { __box: { backgroundColor: "#64558f" } },
        dark: { __box: { backgroundColor: "#cebdfe" } },
      },
      plan: { root: [], children: { box: [{ key: "__box" }] } },
    } satisfies NativePayload<Old>);

    expect(
      resolveBlock(old, {}, { scheme: "dark", brand }).child("box").style,
    ).toEqual([{ backgroundColor: "#cebdfe" }]);
  });
});

describe("tokens that share a registry color, with a real generated brand", () => {
  type Pair = Block<
    "Pair",
    {
      children: { edge: object; fill: object; track: object };
      variants: { x: object };
    }
  >;
  const TOKENS_DIR = join(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "..",
    "tokens",
  );
  let real: NativeBrand;

  beforeAll(() => {
    real = generatedBrand(TOKENS_DIR);
  });

  /** A block as the builder writes it: the registry's `#474747` (dark) and `#e2e2e2` (light) under two tokens each. */
  const pair = createNativeBlock<Pair>("Pair", {
    structure: {
      children: { edge: {}, fill: {}, track: {} },
      variants: { x: {} },
    },
    sheets: {
      light: {
        __edge: { borderTopColor: "#c6c6c6" },
        __fill: { backgroundColor: "#e2e2e2" },
        __track: { backgroundColor: "#e2e2e2" },
      },
      dark: {
        __edge: { borderTopColor: "#474747" },
        __fill: { backgroundColor: "#474747" },
        __track: { backgroundColor: "#353535" },
      },
    },
    plan: {
      root: [],
      children: {
        edge: [{ key: "__edge" }],
        fill: [{ key: "__fill" }],
        track: [{ key: "__track" }],
      },
    },
    tokens: {
      __edge: { borderTopColor: "md-sys-color-outline-variant" },
      __fill: { backgroundColor: "md-sys-color-surface-variant" },
      __track: { backgroundColor: "md-sys-color-surface-container-highest" },
    },
  } satisfies NativePayload<Pair>);

  it("gives dark outline-variant and surface-variant each its own color", () => {
    const { dark } = real.colors;
    const outline = dark["md-sys-color-outline-variant"];
    const surface = dark["md-sys-color-surface-variant"];
    const read = resolveBlock(pair, {}, { scheme: "dark", brand: real });

    expect(outline).not.toBe(surface);
    expect(read.child("edge").style).toEqual([{ borderTopColor: outline }]);
    expect(read.child("fill").style).toEqual([{ backgroundColor: surface }]);
  });

  it("gives light surface-container-highest and surface-variant each its own color", () => {
    const { light } = real.colors;
    const highest = light["md-sys-color-surface-container-highest"];
    const surface = light["md-sys-color-surface-variant"];
    const read = resolveBlock(pair, {}, { scheme: "light", brand: real });

    expect(highest).not.toBe(surface);
    expect(read.child("track").style).toEqual([{ backgroundColor: highest }]);
    expect(read.child("fill").style).toEqual([{ backgroundColor: surface }]);
  });
});
