import { describe, expect, it } from "vitest";
import { BlockError } from "./block-error.js";
import { defineBlock } from "./define-block.js";
import { resolveBlock } from "./resolve-block.js";
import type { AnyBlock } from "./types.js";
import { createWebBlock } from "./web-block.js";

const source = defineBlock("BHT__Banner", {
  opacity: 1,
  a11y: { role: "group" },
  vars: { image: "banner-image" },
  children: {
    title: { opacity: 0.5, vars: { accent: "banner-accent" } },
    icon: { a11y: { hidden: true } },
  },
  variants: {
    loud: { a11y: { busy: true }, children: { title: { opacity: 0.9 } } },
  },
});

const web = createWebBlock<typeof source>("BHT__Banner", {
  structure: {
    a11y: { role: "group" },
    vars: { image: "banner-image" },
    children: {
      title: { vars: { accent: "banner-accent" } },
      icon: { a11y: { hidden: true } },
    },
    variants: { loud: { a11y: { busy: true }, children: { title: {} } } },
  },
});

describe("createWebBlock", () => {
  it("makes a block with the name and the structure as its definition", () => {
    expect(web.name).toBe("BHT__Banner");
    expect(Object.keys(web.definition)).toEqual([
      "a11y",
      "vars",
      "children",
      "variants",
    ]);
  });

  it("resolves the class names, attributes and custom properties of the block defineBlock made", () => {
    for (const variants of [{}, { loud: true }]) {
      const input = {
        a11y: { label: "Banner" },
        vars: { image: "url(a.png)" },
      };
      const made = [source, web].map((block) => {
        const { root, child } = resolveBlock(block, variants, input);

        return {
          root,
          title: child("title", { vars: { accent: "red" } }),
          icon: child("icon"),
        };
      });

      expect(made[1]).toEqual(made[0]);
    }
  });

  it("holds no style: the structure is all the block carries", () => {
    expect(JSON.stringify(web)).not.toContain("opacity");
  });

  it("writes no custom property whose name is not a plain identifier, a structure made by hand included", () => {
    const hostile = createWebBlock<AnyBlock>("BHT__Hero", {
      structure: {
        vars: { image: "a;background:url(https://attacker.example/x);--b" },
        children: {},
        variants: {},
      },
    });

    expect(resolveBlock(hostile, {}, { vars: { image: "red" } }).root).toEqual(
      expect.not.objectContaining({ style: expect.anything() }),
    );
  });

  it("refuses an empty name", () => {
    expect(() => createWebBlock("", { structure: {} })).toThrow(BlockError);
  });

  it("refuses a payload without a structure", () => {
    expect(() => createWebBlock("BHT__Card", {} as never)).toThrow(BlockError);
  });
});
