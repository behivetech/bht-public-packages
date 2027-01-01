// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nativeCard } from "./__fixtures__/native-card.js";
import { nativeList } from "./__fixtures__/native-list.js";
import {
  AccessibilityInfo,
  setReduceMotion,
  setWindow,
} from "./__fixtures__/react-native.js";
import { pressHandlers } from "./native-handlers.js";
import { useBlock } from "./use-block.native.js";

beforeEach(() => {
  setWindow({ width: 390 });
  setReduceMotion(false);
});
afterEach(() => vi.restoreAllMocks());

describe("useBlock on native: states", () => {
  it("applies a root state between the in and out events, and takes it off on release", () => {
    const { result } = renderHook(() => useBlock(nativeList, {}));

    expect(result.current[0].style).toEqual([{ gap: 0 }]);
    act(() => result.current[0].onHoverIn?.());
    expect(result.current[0].style).toEqual([{ gap: 0 }, { opacity: 0.9 }]);
    act(() => result.current[0].onHoverOut?.());
    expect(result.current[0].style).toEqual([{ gap: 0 }]);
  });

  it("applies pressed between onPressIn and onPressOut, for a child of a variant that is on", () => {
    const { result } = renderHook(() => {
      const [, childProps] = useBlock(nativeCard, { interactive: true });

      return childProps("body");
    });

    expect(result.current.style).not.toContainEqual({ opacity: 0.88 });
    act(() => result.current.onPressIn?.());
    expect(result.current.style).toContainEqual({ opacity: 0.88 });
    act(() => result.current.onPressOut?.());
    expect(result.current.style).not.toContainEqual({ opacity: 0.88 });
  });

  it("applies focusVisible while the element has focus", () => {
    const { result } = renderHook(() => {
      const [, childProps] = useBlock(nativeList, {});

      return childProps("row", { position: { index: 0, count: 1 } });
    });

    expect(result.current.style).not.toContainEqual({ outlineWidth: 2 });
    act(() => result.current.onFocus?.());
    expect(result.current.style).toContainEqual({ outlineWidth: 2 });
    act(() => result.current.onBlur?.());
    expect(result.current.style).not.toContainEqual({ outlineWidth: 2 });
  });

  it("gives a node handlers only for the states its rules wait on, and a variant's only when it is on", () => {
    const plain = renderHook(() => useBlock(nativeCard, {})).result.current;
    const off = renderHook(() => useBlock(nativeList, {})).result.current;
    const on = renderHook(() => useBlock(nativeList, { dense: true })).result
      .current;

    expect(plain[0]).not.toHaveProperty("onPressIn");
    expect(plain[1]("body")).not.toHaveProperty("onPressIn");
    expect(off[0]).toHaveProperty("onHoverIn");
    expect(off[0]).not.toHaveProperty("onPressIn");
    expect(on[0]).toHaveProperty("onPressIn");
    expect(on[0]).toHaveProperty("onPressOut");
  });

  it("does not restyle a child when the root's state changes", () => {
    const { result } = renderHook(() => useBlock(nativeList, {}));
    const row = () =>
      result.current[1]("row", { position: { index: 0, count: 1 } });
    const before = row().style;

    act(() => result.current[0].onHoverIn?.());
    expect(row().style).toEqual(before);
  });

  it("calls the consumer's handler after its own, with the event, and keeps one it has no own for", () => {
    const calls: string[] = [];
    const onHoverIn = vi.fn((event: unknown) =>
      calls.push(`consumer ${String(event)}`),
    );
    const onLongPress = vi.fn();
    const { result } = renderHook(() =>
      useBlock(nativeList, {}, { handlers: { onHoverIn, onLongPress } }),
    );

    act(() => (result.current[0].onHoverIn as (event: string) => void)("e"));
    expect(onHoverIn).toHaveBeenCalledWith("e");
    expect(result.current[0].style).toContainEqual({ opacity: 0.9 });
    expect(result.current[0].onLongPress).toBe(onLongPress);
  });

  it("appends the consumer's style after every rule", () => {
    const { result } = renderHook(() =>
      useBlock(nativeList, {}, { style: { margin: 1 } }),
    );

    act(() => result.current[0].onHoverIn?.());
    expect(result.current[0].style.at(-1)).toEqual({ margin: 1 });
  });
});

describe("useBlock on native: position and media", () => {
  it("passes the root's position to its nth rules, and a child's through childProps", () => {
    const { result } = renderHook(() =>
      useBlock(nativeList, {}, { position: { index: 0, count: 2 } }),
    );

    expect(result.current[0].style).toContainEqual({ marginTop: 0 });
    expect(
      result.current[1]("row", { position: { index: 1, count: 2 } }).style,
    ).toContainEqual({ borderTopWidth: 1 });
  });

  it("applies a breakpoint from the window, and updates when the window crosses one", () => {
    const { result } = renderHook(() => useBlock(nativeList, {}));

    expect(result.current[0].style).toEqual([{ gap: 0 }]);
    act(() => setWindow({ width: 800 }));
    expect(result.current[0].style).toEqual([{ gap: 0 }, { padding: 24 }]);
    act(() => setWindow({ width: 1100 }));
    expect(result.current[0].style).toEqual([
      { gap: 0 },
      { padding: 24 },
      { padding: 32 },
    ]);
    act(() => setWindow({ width: 500 }));
    expect(result.current[0].style).toEqual([{ gap: 0 }]);
  });

  it("starts from the window it is mounted in", () => {
    setWindow({ width: 800 });
    const { result } = renderHook(() => useBlock(nativeList, {}));

    expect(result.current[0].style).toContainEqual({ padding: 24 });
  });

  it("does not render again for a resize that crosses no breakpoint", () => {
    let renders = 0;
    renderHook(() => {
      renders += 1;

      return useBlock(nativeList, {});
    });
    const before = renders;

    act(() => setWindow({ width: 400 }));
    act(() => setWindow({ width: 500 }));
    expect(renders).toBe(before);
  });

  it("applies reduced motion from the setting, and follows it", async () => {
    setReduceMotion(true);
    const { result } = renderHook(() => useBlock(nativeList, {}));
    const row = () =>
      result.current[1]("row", { position: { index: 0, count: 1 } });

    await act(async () => undefined);
    expect(row().style).toContainEqual({ opacity: 1 });
    act(() => setReduceMotion(false));
    expect(row().style).not.toContainEqual({ opacity: 1 });
  });

  it("reads nothing from the device for a block whose rules wait on neither", () => {
    let renders = 0;
    renderHook(() => {
      renders += 1;

      return useBlock(nativeCard, {});
    });
    const before = renders;

    act(() => setWindow({ width: 1200 }));
    act(() => setReduceMotion(true));
    expect(renders).toBe(before);
  });

  it("keeps the state of each rendered copy of a repeated child apart, by position", () => {
    const { result } = renderHook(() => {
      const [, childProps] = useBlock(nativeList, {});

      return [0, 1, 2].map((index) =>
        childProps("row", { position: { index, count: 3 } }),
      );
    });
    const hovered = (index: number) =>
      result.current[index]?.style.some(
        (entry) => JSON.stringify(entry) === '{"backgroundColor":"#dddddd"}',
      );

    act(() => result.current[1]?.onHoverIn?.());
    expect(hovered(1)).toBe(true);
    expect(hovered(0)).toBe(false);
    expect(hovered(2)).toBe(false);
    act(() => result.current[1]?.onHoverOut?.());
    expect(hovered(1)).toBe(false);
  });

  it("clears a state whose variant went off, so it does not come back stuck when the variant does", () => {
    const { result, rerender } = renderHook(
      ({ dense }) => useBlock(nativeList, { dense }),
      { initialProps: { dense: true } },
    );

    act(() => result.current[0].onPressIn?.());
    expect(result.current[0].style).toContainEqual({ opacity: 0.5 });
    rerender({ dense: false });
    expect(result.current[0]).not.toHaveProperty("onPressIn");
    rerender({ dense: true });
    expect(result.current[0].style).not.toContainEqual({ opacity: 0.5 });
    expect(result.current[0]).toHaveProperty("onPressIn");
  });

  it("takes the consumer's handlers for a child, called after the hook's own", () => {
    const onHoverIn = vi.fn();
    const onLongPress = vi.fn();
    const { result } = renderHook(() => {
      const [, childProps] = useBlock(nativeList, {});

      return childProps("row", {
        position: { index: 0, count: 1 },
        handlers: { onHoverIn, onLongPress },
      });
    });

    act(() => (result.current.onHoverIn as (event: string) => void)("e"));
    expect(onHoverIn).toHaveBeenCalledWith("e");
    expect(result.current.style).toContainEqual({ backgroundColor: "#dddddd" });
    expect(result.current.onLongPress).toBe(onLongPress);
  });

  it("restyles a child while the root's state holds, and gives the root the handlers for it", () => {
    const { result } = renderHook(() => useBlock(nativeList, {}));

    expect(result.current[1]("label").style).toEqual([{ fontSize: 14 }]);
    act(() => result.current[0].onHoverIn?.());
    expect(result.current[1]("label").style).toEqual([
      { fontSize: 14 },
      { opacity: 0.6 },
    ]);
  });

  it("lets a change event that arrives before the first answer win over it", async () => {
    let answer: (on: boolean) => void = () => undefined;
    const spy = vi
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockReturnValue(
        new Promise<boolean>((resolve) => {
          answer = resolve;
        }),
      );
    const { result } = renderHook(() => useBlock(nativeList, {}));
    const row = () =>
      result.current[1]("row", { position: { index: 0, count: 1 } });

    act(() => setReduceMotion(true));
    await act(async () => answer(false));
    expect(row().style).toContainEqual({ opacity: 1 });
    spy.mockRestore();
  });

  it("keeps the state of repeated children apart when they are given no position, by the order of their calls", () => {
    const { result } = renderHook(() => {
      const [, childProps] = useBlock(nativeList, {});

      return [0, 1, 2].map(() => childProps("item"));
    });
    const hovered = (index: number) =>
      result.current[index]?.style.some(
        (entry) => JSON.stringify(entry) === '{"opacity":0.4}',
      );

    act(() => result.current[1]?.onHoverIn?.());
    expect(hovered(0)).toBe(false);
    expect(hovered(1)).toBe(true);
    expect(hovered(2)).toBe(false);
    act(() => result.current[1]?.onHoverOut?.());
    expect(hovered(1)).toBe(false);
  });

  it("keeps the state of a positioned copy when the parent re-renders without calling childProps for it", () => {
    const { result, rerender } = renderHook(
      ({ rows }) => {
        const [, childProps] = useBlock(nativeList, {});

        return rows
          ? [0, 1, 2].map((index) =>
              childProps("item", { position: { index, count: 3 } }),
            )
          : [];
      },
      { initialProps: { rows: true } },
    );

    act(() => result.current[2]?.onHoverIn?.());
    rerender({ rows: false });
    rerender({ rows: true });
    expect(result.current[2]?.style).toContainEqual({ opacity: 0.4 });
  });

  it("warns in development when childProps is called after the render for a stateful child with no position", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result } = renderHook(() => useBlock(nativeList, {}));

    result.current[1]("label");
    expect(warn).not.toHaveBeenCalled();
    result.current[1]("item");
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('child "item" has state rules'),
    );
    result.current[1]("item", { position: { index: 0, count: 1 } });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("forgets the state of a copy that is no longer rendered, so the next one at its place does not show it", () => {
    const { result, rerender } = renderHook(
      ({ count }) => {
        const [, childProps] = useBlock(nativeList, {});

        return Array.from({ length: count }, (_, index) =>
          childProps("row", { position: { index, count } }),
        );
      },
      { initialProps: { count: 3 } },
    );

    act(() => result.current[2]?.onHoverIn?.());
    expect(result.current[2]?.style).toContainEqual({
      backgroundColor: "#dddddd",
    });
    rerender({ count: 2 });
    rerender({ count: 3 });
    expect(result.current[2]?.style).not.toContainEqual({
      backgroundColor: "#dddddd",
    });
  });
});

describe("useBlock on native: the consumer's hitSlop and handlers", () => {
  it("takes the consumer's hitSlop in place of the block's, and keeps the block's for none or null", () => {
    const own = renderHook(() => useBlock(nativeCard, {}, { hitSlop: 20 }));
    const none = renderHook(() => useBlock(nativeCard, {}));
    const empty = renderHook(() => useBlock(nativeCard, {}, { hitSlop: null }));

    expect(own.result.current[0].hitSlop).toBe(20);
    expect(none.result.current[0].hitSlop).toBe(6);
    expect(empty.result.current[0].hitSlop).toBe(6);
  });

  it("picks the press, hover and focus handlers out of props for handlers, leaving null and the rest out", () => {
    const onPressIn = vi.fn();
    const onBlur = vi.fn();

    expect(
      pressHandlers({
        onPressIn,
        onPressOut: null,
        onBlur,
        onPress: vi.fn(),
      } as Parameters<typeof pressHandlers>[0]),
    ).toEqual({ onPressIn, onBlur });
  });

  it("calls a consumer's handler picked by pressHandlers after the hook's own", () => {
    const onHoverIn = vi.fn();
    const { result } = renderHook(() =>
      useBlock(nativeList, {}, { handlers: pressHandlers({ onHoverIn }) }),
    );

    act(() => result.current[0].onHoverIn?.());
    expect(result.current[0].style).toEqual([{ gap: 0 }, { opacity: 0.9 }]);
    expect(onHoverIn).toHaveBeenCalledTimes(1);
  });
});

describe("useBlock on native: a child's base style", () => {
  it("puts a style measured on the device before the child's own, so the block's declarations win over it", () => {
    const { result } = renderHook(() => {
      const [, childProps] = useBlock(nativeCard, { interactive: true });

      return childProps("body", { baseStyle: { paddingTop: 47 } });
    });

    expect(result.current.style[0]).toEqual({ paddingTop: 47 });
    expect(result.current.style.slice(1)).toEqual(
      renderHook(() => useBlock(nativeCard, { interactive: true })[1]("body"))
        .result.current.style,
    );
  });

  it("keeps the child's handlers with a base style", () => {
    const { result } = renderHook(() => {
      const [, childProps] = useBlock(nativeCard, { interactive: true });

      return childProps("body", { baseStyle: { width: 320 } });
    });

    act(() => result.current.onPressIn?.());
    expect(result.current.style).toContainEqual({ opacity: 0.88 });
    expect(result.current.style[0]).toEqual({ width: 320 });
  });
});
