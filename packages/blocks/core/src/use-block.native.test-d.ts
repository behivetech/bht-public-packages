import { describe, expectTypeOf, it } from "vitest";
import { defineBlock } from "./define-block.js";
import type { NativeProps } from "./native-types.js";
import { useBlock } from "./use-block.native.js";

const sample = defineBlock("BHT__Sample", {
  display: "flex",
  children: { label: { fontWeight: "600" } },
  variants: { primary: { opacity: 1 } },
});

describe("useBlock types on native", () => {
  it("takes the call the web takes, plus the consumer's style", () => {
    useBlock(sample, { primary: true });
    useBlock(sample, { primary: true }, { style: { opacity: 0.5 } });
  });

  it("rejects an unknown variant and an unknown child, as the web does", () => {
    // @ts-expect-error "nope" is not a variant of the block
    useBlock(sample, { nope: true });
    const [, childProps] = useBlock(sample, {});

    // @ts-expect-error "icon" is not a child of the block
    childProps("icon");
  });

  it("refuses a className for a child: the web alone takes one (#578)", () => {
    const [, childProps] = useBlock(sample, {});

    // @ts-expect-error `className` is web-only; native takes no class names
    childProps("label", { className: "column" });
  });

  it("returns NativeProps, which carry style and no className", () => {
    const [rootProps, childProps] = useBlock(sample, {});

    expectTypeOf(rootProps).toEqualTypeOf<NativeProps>();
    expectTypeOf(childProps("label")).toEqualTypeOf<NativeProps>();
    expectTypeOf(rootProps).not.toHaveProperty("className");
    // objects, so the array is accepted as the `style` prop of View, Text and Pressable
    expectTypeOf(rootProps.style).toEqualTypeOf<readonly object[]>();
  });
});
