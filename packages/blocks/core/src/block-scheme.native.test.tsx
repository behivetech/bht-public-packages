// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { setDeviceScheme } from "./__fixtures__/react-native.js";
import { BlockSchemeProvider, useBlockScheme } from "./block-scheme.js";

afterEach(() => setDeviceScheme("light"));

describe("useBlockScheme", () => {
  it("follows the device without a provider, and reads light when the device reports none", () => {
    setDeviceScheme("dark");
    expect(renderHook(() => useBlockScheme()).result.current).toBe("dark");
    setDeviceScheme(null);
    expect(renderHook(() => useBlockScheme()).result.current).toBe("light");
  });

  it("returns the scheme the nearest provider forces, over the device's", () => {
    setDeviceScheme("light");
    const wrapper = ({ children }: { children?: ReactNode }) =>
      createElement(BlockSchemeProvider, { scheme: "dark" }, children);

    expect(renderHook(() => useBlockScheme(), { wrapper }).result.current).toBe(
      "dark",
    );
  });
});
