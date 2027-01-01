import { describe, it } from "vitest";
import { defineBlock } from "./define-block.js";
import { resolveBlock } from "./resolve-block.js";
import { useBlock } from "./use-block.js";

const banner = defineBlock("BHT__Banner", {
  vars: { image: "banner-image" },
  children: { title: { vars: { accent: "banner-accent" } }, plain: {} },
});
const bare = defineBlock("BHT__Bare", { children: { label: {} } });

describe("vars types", () => {
  it("accepts a declared name and refuses any other", () => {
    useBlock(banner, {}, { vars: { image: "x" } });
    // @ts-expect-error "other" is not a var of the root
    useBlock(banner, {}, { vars: { other: "x" } });
    // @ts-expect-error a var holds a string
    useBlock(banner, {}, { vars: { image: 1 } });
    resolveBlock(banner, {}).child("title", { vars: { accent: "x" } });
    // @ts-expect-error "image" is the root's var, not the child's
    resolveBlock(banner, {}).child("title", { vars: { image: "x" } });
    // @ts-expect-error the child "plain" declares no vars
    resolveBlock(banner, {}).child("plain", { vars: { accent: "x" } });
  });

  it("refuses every name on a block that declares none", () => {
    // @ts-expect-error the block declares no vars
    useBlock(bare, {}, { vars: { image: "x" } });
  });

  it("refuses vars in a child a variant changes", () => {
    defineBlock("BHT__VC", {
      children: { label: {} },
      variants: {
        on: {
          children: {
            // @ts-expect-error childProps reads the child's own vars, not a variant's
            label: { vars: { accent: "x" } },
          },
        },
      },
    });
  });

  it("refuses vars in a variant", () => {
    defineBlock("BHT__V", {
      variants: {
        // @ts-expect-error a variant has no vars
        a: { vars: { image: "x" } },
      },
    });
  });
});
