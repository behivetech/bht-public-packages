// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The hook keeps the device's answer in module state, so each test loads a fresh copy of it, with the
 * libraries that share its React, and starts with the setting unknown.
 */
const load = async () => {
  vi.resetModules();
  const testing = await import("@testing-library/react");
  const device = await import("./__fixtures__/react-native.js");
  const { useReducedMotion } = await import("./reduced-motion.native.js");

  return { ...testing, ...device, useReducedMotion };
};

beforeEach(() => vi.restoreAllMocks());
afterEach(() => vi.restoreAllMocks());

describe("useReducedMotion", () => {
  it("is true until the device has answered, then follows the answer", async () => {
    const { act, renderHook, AccessibilityInfo, useReducedMotion } =
      await load();
    let answer: (reduced: boolean) => void = () => undefined;

    vi.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockReturnValue(
      new Promise<boolean>((resolve) => {
        answer = resolve;
      }),
    );
    const { result } = renderHook(() => useReducedMotion());

    expect(result.current).toBe(true);
    await act(async () => answer(false));
    expect(result.current).toBe(false);
  });

  it("lets a change event that arrives before the answer win over it", async () => {
    const {
      act,
      renderHook,
      setReduceMotion,
      AccessibilityInfo,
      useReducedMotion,
    } = await load();
    let answer: (reduced: boolean) => void = () => undefined;

    vi.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockReturnValue(
      new Promise<boolean>((resolve) => {
        answer = resolve;
      }),
    );
    const { result } = renderHook(() => useReducedMotion());

    act(() => setReduceMotion(true));
    await act(async () => answer(false));
    expect(result.current).toBe(true);
  });

  it("starts a later mount with the answer it knows, and follows a change while mounted", async () => {
    const { act, renderHook, setReduceMotion, useReducedMotion } = await load();
    const first = renderHook(() => useReducedMotion());

    await act(async () => undefined);
    expect(first.result.current).toBe(false);
    act(() => setReduceMotion(true));
    expect(first.result.current).toBe(true);
    expect(renderHook(() => useReducedMotion()).result.current).toBe(true);
  });

  it("keeps asking at the next mount when the setting could not be read", async () => {
    const { act, renderHook, AccessibilityInfo, useReducedMotion } =
      await load();
    const read = vi
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockRejectedValueOnce(new Error("unavailable"));
    const first = renderHook(() => useReducedMotion());

    await act(async () => undefined);
    expect(first.result.current).toBe(true);
    first.unmount();
    read.mockResolvedValue(false);
    const second = renderHook(() => useReducedMotion());

    await act(async () => undefined);
    expect(second.result.current).toBe(false);
  });

  it("stops listening when the component unmounts", async () => {
    const { act, renderHook, setReduceMotion, useReducedMotion } = await load();
    const { result, unmount } = renderHook(() => useReducedMotion());

    await act(async () => undefined);
    unmount();
    act(() => setReduceMotion(true));
    expect(result.current).toBe(false);
  });
});
