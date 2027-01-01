import { describe, expectTypeOf, it } from "vitest";
import { defineBlock } from "./define-block.js";
import { fakeToken } from "./fake-tokens.js";
import { resolveBlock } from "./resolve-block.js";
import type { ChildNames, VariantNames, VariantsOf } from "./types.js";

const primary = fakeToken<"color">("md-sys-color-primary");
const spacing = fakeToken<"length">("spacing-2");

const sample = defineBlock("BHT__Sample", {
  display: "flex",
  alignItems: "center",
  children: {
    label: { fontWeight: "600" },
    spinner: { opacity: 0.5 },
    laneTitle: { marginInlineStart: 8 },
  },
  variants: {
    primary: { backgroundColor: primary },
    iconOnly: {
      paddingInline: 0,
      children: { label: { justifyContent: "center" } },
    },
    disabled: { opacity: 0.4 },
  },
});

type Pick2 = "primary" | "disabled";
declare const pick: Pick2;

describe("defineBlock types", () => {
  it("captures child and variant names as literal types", () => {
    expectTypeOf<VariantNames<typeof sample>>().toEqualTypeOf<
      "primary" | "iconOnly" | "disabled"
    >();
    expectTypeOf<ChildNames<typeof sample>>().toEqualTypeOf<
      "label" | "spinner" | "laneTitle"
    >();
    expectTypeOf<keyof VariantsOf<typeof sample>>().toEqualTypeOf<
      "primary" | "iconOnly" | "disabled"
    >();
  });

  it("keeps the block name as a literal type", () => {
    expectTypeOf(sample.name).toEqualTypeOf<"BHT__Sample">();
  });

  it("accepts a declared variant, including a computed key from a union", () => {
    resolveBlock(sample, { primary: true, iconOnly: false });
    resolveBlock(sample, { [pick]: true });
  });

  it("rejects a variant the block does not define", () => {
    // @ts-expect-error "nope" is not a variant of the block
    resolveBlock(sample, { nope: true });
  });

  it("rejects any variant on a block that declares no variants", () => {
    const plain = defineBlock("BHT__Plain", { opacity: 1 });
    const onlyChildren = defineBlock("BHT__Kids", {
      children: { label: {} },
    });

    resolveBlock(plain, {});
    resolveBlock(onlyChildren, {});
    // @ts-expect-error a block with no variants accepts none
    resolveBlock(plain, { nope: true });
    // @ts-expect-error a block with only children accepts no variant either
    resolveBlock(onlyChildren, { nope: true });
  });

  it("keeps VariantsOf extendable, and rest objects pass to resolveBlock", () => {
    const plain = defineBlock("BHT__Plain", { opacity: 1 });

    interface Props extends VariantsOf<typeof plain> {
      title: string;
    }
    type Merged = VariantsOf<typeof plain> & { title: string };
    const props: Props = { title: "a" };
    const merged: Merged = { title: "b" };
    const { title, ...variants } = props;
    const { title: mergedTitle, ...mergedVariants } = merged;
    const { title: sampleTitle, ...sampleVariants } = {
      title: "c",
      primary: true,
    };

    expectTypeOf(title).toEqualTypeOf<string>();
    expectTypeOf(mergedTitle).toEqualTypeOf<string>();
    expectTypeOf(sampleTitle).toEqualTypeOf<string>();
    resolveBlock(plain, variants);
    resolveBlock(plain, mergedVariants);
    resolveBlock(sample, sampleVariants);
  });

  it("rejects a child the block does not define", () => {
    const { child } = resolveBlock(sample, {});

    child("label");
    // @ts-expect-error "icon" is not a child of the block
    child("icon");
  });

  it("rejects a variant that nests a child the top level does not declare", () => {
    defineBlock("BHT__Bad", {
      children: { label: {} },
      variants: {
        // @ts-expect-error "icon" is not in the top-level children
        big: { children: { icon: { opacity: 1 } } },
      },
    });
  });

  it("rejects an unknown style property at the root, in a child and in a variant", () => {
    // @ts-expect-error "colr" is not a style property
    defineBlock("BHT__Bad", { colr: "#fff" });
    defineBlock("BHT__Bad", {
      // @ts-expect-error unknown property inside a child
      children: { label: { colr: "#fff" } },
    });
    defineBlock("BHT__Bad", {
      // @ts-expect-error unknown property inside a variant
      variants: { big: { colr: "#fff" } },
    });
    defineBlock("BHT__Bad", {
      children: { label: {} },
      variants: {
        // @ts-expect-error unknown property inside a child nested in a variant
        big: { children: { label: { colr: "#fff" } } },
      },
    });
  });

  it("rejects a web-only property at the top level", () => {
    // @ts-expect-error "cursor" is web-only
    defineBlock("BHT__Bad", { cursor: "pointer" });
  });

  it("rejects a child with variants or children, and a variant with variants", () => {
    defineBlock("BHT__Bad", {
      // @ts-expect-error a child never has variants
      children: { label: { variants: {} } },
    });
    defineBlock("BHT__Bad", {
      // @ts-expect-error a child never has children
      children: { label: { children: {} } },
    });
    defineBlock("BHT__Bad", {
      // @ts-expect-error a variant never has variants
      variants: { big: { variants: {} } },
    });
  });

  it("rejects an invalid value", () => {
    // @ts-expect-error `em` is only valid for letterSpacing
    defineBlock("BHT__Bad", { width: "2em" });
    // @ts-expect-error a unitless line-height is refused
    defineBlock("BHT__Bad", { lineHeight: "1.5" });
    // @ts-expect-error a token of the wrong kind
    defineBlock("BHT__Bad", { backgroundColor: spacing });
    // @ts-expect-error a keyword the property does not list
    defineBlock("BHT__Bad", { alignItems: "middle" });
    defineBlock("BHT__Ok", { backgroundColor: primary, padding: spacing });
  });

  it("accepts a shadow token or none for boxShadow, and nothing else", () => {
    const elevation = fakeToken<"shadow">("md-sys-elevation-level1");

    defineBlock("BHT__Ok", { boxShadow: elevation });
    defineBlock("BHT__Ok", { boxShadow: "none" });
    // @ts-expect-error a color token is not a shadow
    defineBlock("BHT__Bad", { boxShadow: primary });
    // @ts-expect-error a raw string is not a shadow
    defineBlock("BHT__Bad", { boxShadow: "0 1px 2px #000" });
  });

  it("accepts a11y where the contract has it, and refuses a runtime key or a role in a variant", () => {
    defineBlock("BHT__Ok", {
      a11y: { role: "button", disabled: false },
      children: { icon: { a11y: { hidden: true } } },
      variants: {
        disabled: {
          a11y: { disabled: true },
          children: { icon: { a11y: { role: "img" } } },
        },
      },
    });
    // @ts-expect-error a label is text: it goes to useBlock, not a definition
    defineBlock("BHT__Bad", { a11y: { label: "Save" } });
    // @ts-expect-error a role that is not an ARIA role
    defineBlock("BHT__Bad", { a11y: { role: "buton" } });
    defineBlock("BHT__Bad", {
      variants: {
        // @ts-expect-error a variant holds state keys only: it cannot change a role
        v: { a11y: { role: "button" } },
      },
    });
    defineBlock("BHT__Bad", {
      children: {
        // @ts-expect-error an unknown key in a child's a11y
        a: { a11y: { colour: true } },
      },
    });
  });
});
