import { describe, it } from "vitest";
import { defineBlock } from "./define-block.js";
import type { StylesFor } from "./types.js";
import { useBlock } from "./use-block.js";

const button = defineBlock("BHT__Button", {
  children: { label: { fontWeight: "600" } },
  variants: { primary: { opacity: 1 }, disabled: { opacity: 0.4 } },
});
const bare = defineBlock("BHT__Bare", { display: "flex" });

const good = defineBlock("Good", {
  children: { label: { fontWeight: "700" } },
  variants: { primary: { opacity: 0.9 } },
});
const unknownChild = defineBlock("BadChild", {
  children: { icon: { opacity: 1 } },
});
const unknownVariant = defineBlock("BadVariant", {
  variants: { loud: { opacity: 1 } },
});
const rootOnly = defineBlock("RootOnly", { opacity: 1 });

describe("StylesFor", () => {
  it("accepts an override that names only children and variants the block has", () => {
    useBlock(button, {}, { styles: good });
    useBlock(button, {}, { styles: rootOnly });
    const prop: StylesFor<typeof button> | undefined = good;

    void prop;
  });

  it("rejects an override that names a child the block does not have", () => {
    // @ts-expect-error "icon" is not a child of the button
    useBlock(button, {}, { styles: unknownChild });
  });

  it("rejects an override that names a variant the block does not have", () => {
    // @ts-expect-error "loud" is not a variant of the button
    useBlock(button, {}, { styles: unknownVariant });
  });

  it("rejects any child or variant on a block that has none", () => {
    useBlock(bare, {}, { styles: rootOnly });
    // @ts-expect-error the bare block has no children to override
    useBlock(bare, {}, { styles: good });
  });

  it("rejects a raw object", () => {
    // @ts-expect-error a style object is not a block
    useBlock(button, {}, { styles: { opacity: 1 } });
  });
});
