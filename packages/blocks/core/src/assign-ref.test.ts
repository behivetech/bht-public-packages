import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { assignRef } from "./assign-ref.js";

describe("assignRef", () => {
  it("returns the cleanup a callback ref returns", () => {
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);

    expect(assignRef(ref, "node")).toBe(cleanup);
    expect(ref).toHaveBeenCalledWith("node");
    expect(cleanup).not.toHaveBeenCalled();
  });

  it("returns nothing for a callback ref that returns nothing, a ref object and no ref", () => {
    const callback = vi.fn();
    const object = createRef<string>();

    expect(assignRef(callback, "node")).toBeUndefined();
    expect(callback).toHaveBeenCalledWith("node");
    expect(assignRef(object, "node")).toBeUndefined();
    expect(object.current).toBe("node");
    expect(assignRef(object, null)).toBeUndefined();
    expect(object.current).toBeNull();
    expect(assignRef(undefined, "node")).toBeUndefined();
  });
});
