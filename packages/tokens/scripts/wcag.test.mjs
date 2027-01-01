/**
 * Tests for the WCAG contrast math published as `@behivetech/tokens/wcag`:
 * the ratios of known pairs, and that a color in another form is refused.
 *
 * Run with `pnpm --filter @behivetech/tokens test`.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MIN_TEXT_CONTRAST, contrast, luminance } from "./wcag.mjs";

const BLACK = "#000000";
const WHITE = "#ffffff";
const MAX_RATIO = 21;
/** The light scheme's primary: white on it is 6.49:1. */
const PRIMARY = "#64558f";
const WHITE_ON_PRIMARY = 6.49;
const HUNDREDTH = 0.005;

describe("the WCAG contrast math", () => {
  it("measures black on white at 21:1 and a color on itself at 1:1", () => {
    assert.equal(contrast(BLACK, WHITE), MAX_RATIO);
    assert.equal(contrast(PRIMARY, PRIMARY), 1);
  });

  it("gives the same ratio whichever color comes first, in either letter case", () => {
    assert.equal(contrast(WHITE, PRIMARY), contrast(PRIMARY, WHITE));
    assert.equal(
      contrast(WHITE.toUpperCase(), PRIMARY.toUpperCase()),
      contrast(WHITE, PRIMARY),
    );
    assert.ok(
      Math.abs(contrast(WHITE, PRIMARY) - WHITE_ON_PRIMARY) < HUNDREDTH,
    );
    assert.ok(contrast(WHITE, PRIMARY) >= MIN_TEXT_CONTRAST);
  });

  it("reads black as 0 and white as 1", () => {
    assert.equal(luminance(BLACK), 0);
    assert.equal(luminance(WHITE), 1);
  });

  // `#fff` read as six digits is `#000fff`: 2.51:1 against black where the answer is 21:1.
  for (const color of ["#fff", "#ffffff80", "ffffff", "white", "", undefined]) {
    it(`refuses ${JSON.stringify(color)} instead of measuring something else`, () => {
      assert.throws(() => luminance(color), TypeError);
      assert.throws(() => contrast(color, BLACK), TypeError);
      assert.throws(() => contrast(BLACK, color), TypeError);
    });
  }
});
