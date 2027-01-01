import { describe, expectTypeOf, it } from "vitest";
import { defineBlock } from "./define-block.js";
import { useBlock } from "./use-block.js";
import type { WebProps } from "./types.js";

const sample = defineBlock("BHT__Sample", {
  display: "flex",
  children: { label: { fontWeight: "600" }, spinner: { opacity: 0.5 } },
  variants: {
    primary: { opacity: 1 },
    disabled: { opacity: 0.4 },
  },
});

const bare = defineBlock("BHT__Bare", { display: "flex" });

type Pick2 = "primary" | "disabled";
declare const pick: Pick2;

describe("useBlock types", () => {
  it("accepts a declared variant and a computed key from a union of variants", () => {
    useBlock(sample, { primary: true, disabled: false });
    useBlock(sample, { [pick]: true });
    useBlock(sample, {});
  });

  it("rejects an unknown variant", () => {
    // @ts-expect-error "nope" is not a variant of the block
    useBlock(sample, { nope: true });
    // @ts-expect-error a block with no variants takes no key
    useBlock(bare, { primary: true });
  });

  it("does not take the native-only members: style is not an option of the web call", () => {
    // @ts-expect-error `style` is native-only and must not leak into the web type
    useBlock(sample, {}, { style: { opacity: 1 } });
    useBlock(sample, {}, { className: "consumer" });
  });

  it("takes a className for a child, and rejects a style (#578)", () => {
    const [, childProps] = useBlock(sample, {});

    childProps("label", { className: "column" });
    // @ts-expect-error a child's style is native-only
    childProps("label", { style: { opacity: 1 } });
  });

  it("returns a style that holds custom properties only (the run-time vars)", () => {
    const [rootProps] = useBlock(sample, {});

    expectTypeOf(rootProps.style).toEqualTypeOf<
      Readonly<Record<`--${string}`, string>> | undefined
    >();
  });

  it("rejects an unknown child", () => {
    const [, childProps] = useBlock(sample, {});

    // @ts-expect-error "icon" is not a child of the block
    childProps("icon");
    // @ts-expect-error a variant name is not a child name
    childProps("primary");
  });

  it("returns the root's props and a function for a child's", () => {
    const [rootProps, childProps] = useBlock(sample, {});

    expectTypeOf(rootProps).toEqualTypeOf<WebProps>();
    expectTypeOf(childProps("label")).toEqualTypeOf<WebProps>();
    expectTypeOf(childProps("spinner")).toEqualTypeOf<WebProps>();
  });
});
