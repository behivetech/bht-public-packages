// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createNativeBlock } from "./native-runtime.js";
import type { NativePayload } from "./native-types.js";
import type { Block } from "./types.js";
import { useBlock } from "./use-block.native.js";

type PressableBlock = Block<
  "BHT__Pressable",
  {
    a11y: { role: "button" };
    children: { hint: object };
    variants: { disabled: { a11y: { disabled: true } } };
  }
>;

/** A pressable root that restyles while pressed, and a variant that is a state. */
const pressable = createNativeBlock<PressableBlock>("BHT__Pressable", {
  structure: {
    a11y: { role: "button" },
    children: { hint: {} },
    variants: { disabled: { a11y: { disabled: true } } },
  },
  sheets: {
    light: { root: { opacity: 1 }, "root:pressed": { opacity: 0.5 } },
    dark: { root: { opacity: 1 }, "root:pressed": { opacity: 0.5 } },
  },
  plan: {
    root: [
      { key: "root" },
      { key: "root:pressed", when: { state: "pressed" } },
    ],
    children: { hint: [] },
  },
} satisfies NativePayload<PressableBlock>);

describe("useBlock on native: accessibility", () => {
  it("returns the root's accessibility props next to its style and its handlers", () => {
    const { result } = renderHook(() =>
      useBlock(pressable, {}, { a11y: { label: "Save" } }),
    );

    expect(result.current[0]).toMatchObject({
      role: "button",
      accessibilityLabel: "Save",
    });
    expect(result.current[0]).toHaveProperty("onPressIn");
    expect(result.current[0]).not.toHaveProperty("accessibilityState");
  });

  it("follows the variants that are on, render by render", () => {
    const { result, rerender } = renderHook(
      ({ disabled }) => useBlock(pressable, { disabled }),
      { initialProps: { disabled: false } },
    );

    expect(result.current[0]).not.toHaveProperty("accessibilityState");
    rerender({ disabled: true });
    expect(result.current[0].accessibilityState).toEqual({ disabled: true });
  });

  it("keeps a disabled node's interaction state false: pressing it changes no style", () => {
    const { result } = renderHook(() =>
      useBlock(pressable, { disabled: true }),
    );

    act(() => result.current[0].onPressIn?.());
    expect(result.current[0].style).toEqual([{ opacity: 1 }]);
  });

  it("lets go of a state a node had when it became disabled, so it is not pressed after it is enabled again", () => {
    const { result, rerender } = renderHook(
      ({ disabled }) => useBlock(pressable, { disabled }),
      { initialProps: { disabled: false } },
    );

    act(() => result.current[0].onPressIn?.());
    rerender({ disabled: true });
    act(() => result.current[0].onPressOut?.());
    rerender({ disabled: false });
    expect(result.current[0].style).toEqual([{ opacity: 1 }]);
  });

  it("still applies the pressed style while the node is enabled", () => {
    const { result } = renderHook(() => useBlock(pressable, {}));

    act(() => result.current[0].onPressIn?.());
    expect(result.current[0].style).toEqual([{ opacity: 1 }, { opacity: 0.5 }]);
  });

  it("takes a child's runtime accessibility values", () => {
    const { result } = renderHook(() => {
      const [, childProps] = useBlock(pressable, {});

      return childProps("hint", { a11y: { label: "Hint" } });
    });

    expect(result.current.accessibilityLabel).toBe("Hint");
  });
});
