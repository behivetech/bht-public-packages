import { describe, expect, it } from "vitest";
import { invalidHint } from "./invalid-hint.js";

describe("invalidHint", () => {
  it("is the caller's hint, or none, while the control is valid", () => {
    expect(invalidHint(false, "Invalid")).toBeUndefined();
    expect(invalidHint(false, "Invalid", "Opens the list")).toBe(
      "Opens the list",
    );
  });

  it("says the control is invalid, before the caller's hint", () => {
    expect(invalidHint(true, "Invalid")).toBe("Invalid");
    expect(invalidHint(true, "Invalid", "Opens the list")).toBe(
      "Invalid, Opens the list",
    );
  });

  it("sets no empty hint when the label is empty", () => {
    expect(invalidHint(true, "")).toBeUndefined();
    expect(invalidHint(true, "", "Opens the list")).toBe("Opens the list");
  });
});
