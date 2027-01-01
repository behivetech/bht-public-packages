import { UNIVERSAL_STYLE_KEYS } from "@behivetech/blocks.core/build";
import { describe, expect, it } from "vitest";
import { PROPERTY_SPECS, undescribedKeys } from "./property-specs.js";

describe("the property table", () => {
  it("describes every universal property of the core", () => {
    expect(undescribedKeys()).toEqual([]);
  });

  it("describes nothing that is not a universal property", () => {
    expect(
      Object.keys(PROPERTY_SPECS).filter(
        (key) => !UNIVERSAL_STYLE_KEYS.includes(key as never),
      ),
    ).toEqual([]);
  });
});
