// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SafeAreaInsetsContext } from "./__fixtures__/react-native-safe-area-context.js";
import { nodeLoader } from "./__fixtures__/require-safe-area.js";
import { useSafeArea, type SafeAreaInsets } from "./safe-area.native.js";

const NOTCH = { top: 47, right: 0, bottom: 34, left: 0 };
// no inset on any edge: the styles are empty, so they change nothing a block set
const NO_AREA = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  padding: {},
  margin: {},
};

/** A tree under a provider that gives what `insets` returns at each render. */
const provider =
  (insets: () => SafeAreaInsets) =>
  ({ children }: { children: ReactNode }) =>
    createElement(
      SafeAreaInsetsContext.Provider,
      { value: insets() },
      children,
    );

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useSafeArea", () => {
  it("reads the insets of the provider above it on the first render, as numbers and as a padding and a margin of the edges that have one", () => {
    const { result } = renderHook(() => useSafeArea(), {
      wrapper: provider(() => NOTCH),
    });

    expect(result.current).toEqual({
      ...NOTCH,
      padding: { paddingTop: 47, paddingBottom: 34 },
      margin: { marginTop: 47, marginBottom: 34 },
    });
  });

  it("has no insets outside a provider, and does not throw", () => {
    expect(renderHook(() => useSafeArea()).result.current).toEqual(NO_AREA);
  });

  it("has no insets when the app does not have the library, and does not throw", async () => {
    const load = nodeLoader._load;
    const asked = vi
      .spyOn(nodeLoader, "_load")
      .mockImplementation((request, ...rest) => {
        if (request === "react-native-safe-area-context") {
          throw new Error(`Cannot find module '${request}'`);
        }

        return load(request, ...rest);
      });

    // the library is looked for as the module loads, so this needs a fresh copy
    vi.resetModules();
    const fresh = await import("./safe-area.native.js");
    const { result } = renderHook(() => fresh.useSafeArea(), {
      wrapper: provider(() => NOTCH),
    });

    expect(asked.mock.calls.map(([request]) => request)).toContain(
      "react-native-safe-area-context",
    );
    expect(result.current).toEqual(NO_AREA);
  });

  it("follows the provider when the insets change, and keeps the same object while they do not", () => {
    let insets = NOTCH;
    const { result, rerender } = renderHook(() => useSafeArea(), {
      wrapper: provider(() => insets),
    });
    const first = result.current;

    // the same insets in a new object, as the provider gives after a layout pass
    insets = { ...NOTCH };
    rerender();
    expect(result.current).toBe(first);
    // rotated: the notch is on the left
    insets = { top: 0, right: 0, bottom: 21, left: 47 };
    rerender();
    expect(result.current.padding).toEqual({
      paddingBottom: 21,
      paddingLeft: 47,
    });
  });
});
