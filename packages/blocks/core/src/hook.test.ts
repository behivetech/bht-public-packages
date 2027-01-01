import { describe, expect, it } from "vitest";
import { BlockError } from "./block-error.js";
import { fakeToken } from "./fake-tokens.js";
import { hook } from "./hook.js";

describe("hook", () => {
  const primary = fakeToken<"color">("md-sys-color-primary");

  it("makes a token with the name and the fallback", () => {
    expect(hook("button-label-color", primary)).toEqual({
      name: "button-label-color",
      fallback: primary,
    });
  });

  it.each(["", "a;b", "a b", "a}", "-x", "1a", "a\nb"])(
    "refuses the name %j, which could end a declaration or is not a property name",
    (name) => {
      expect(() => hook(name, primary)).toThrow(BlockError);
    },
  );
});
