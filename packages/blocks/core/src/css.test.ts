import { describe, expect, it } from "vitest";
import { css } from "./css.js";
import { fakeToken } from "./fake-tokens.js";

const motion = fakeToken<"duration">("md-sys-motion-duration-short-2");

describe("css", () => {
  it("keeps the raw text and the parts apart, in order", () => {
    const value = css`opacity ${motion} ${0} ${"50%"}`;

    expect(value.strings).toEqual(["opacity ", " ", " ", ""]);
    expect(value.values).toEqual([motion, 0, "50%"]);
  });

  it("keeps a CSS escape as written, not cooked", () => {
    expect(css`"\201C" ${motion}`.strings).toEqual(['"\\201C" ', ""]);
    expect(css`"\f101" ${motion}`.strings).toEqual(['"\\f101" ', ""]);
  });

  it("has one more string than parts", () => {
    const value = css`a${1}b`;

    expect(value.strings).toHaveLength(value.values.length + 1);
  });
});
