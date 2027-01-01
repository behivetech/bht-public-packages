import {
  MEDIA_KEYS,
  NTH_KEYS,
  SCOPE_KEYS,
  STATE_KEYS,
} from "@behivetech/blocks.core/build";
import { describe, expect, it } from "vitest";
import { partition } from "./partition.js";
import { MEDIA_QUERIES, NTH_SELECTORS, STATE_SELECTORS } from "./selectors.js";

describe("the vocabulary the builder writes", () => {
  it("is the vocabulary defineBlock accepts, in the same order", () => {
    expect(Object.keys(STATE_SELECTORS)).toEqual([...STATE_KEYS]);
    expect(Object.keys(NTH_SELECTORS)).toEqual([...NTH_KEYS]);
    expect(Object.keys(MEDIA_QUERIES)).toEqual([...MEDIA_KEYS]);
  });

  it("writes the breakpoints of breakpoints.scss as min-width queries, the phone as a max-width one, and reduced motion and print as their conditions", () => {
    expect(MEDIA_QUERIES).toEqual({
      maxSm: "(max-width: 40rem)",
      sm: "(min-width: 40rem)",
      md: "(min-width: 48rem)",
      lg: "(min-width: 64rem)",
      xl: "(min-width: 80rem)",
      xxl: "(min-width: 96rem)",
      reducedMotion: "(prefers-reduced-motion: reduce)",
      print: "print",
    });
  });
});

describe("the keys each scope may carry", () => {
  const where = { file: "demo.block.ts", path: "BHT__Demo" };

  it.each(["root", "variant", "child"] as const)(
    "lets a %s carry what the shared table says, and nothing a node of that scope cannot have",
    (scope) => {
      for (const key of SCOPE_KEYS[scope]) {
        expect(() => partition(scope, { [key]: {} }, where)).not.toThrow();
      }
    },
  );

  it("refuses children and variants where the table has none, as defineBlock does", () => {
    expect(() => partition("child", { variants: {} }, where)).toThrow(
      'a child cannot have "variants"',
    );
    expect(() => partition("variant", { variants: {} }, where)).toThrow(
      'a variant cannot have "variants"',
    );
  });
});
