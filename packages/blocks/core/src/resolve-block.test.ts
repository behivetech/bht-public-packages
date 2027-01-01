import { getClassName } from "@behivetech/get-class-name";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineBlock } from "./define-block.js";
import { resolveBlock } from "./resolve-block.js";

const button = defineBlock("BHT__Button", {
  alignItems: "center",
  children: {
    label: { fontWeight: "600" },
    laneTitle: { opacity: 1 },
  },
  variants: {
    primary: { opacity: 1 },
    iconOnly: { paddingInline: 0, children: { label: { opacity: 0 } } },
    disabled: { opacity: 0.4 },
    size2xl: { opacity: 1 },
  },
});

const VARIANT_NAMES = ["primary", "iconOnly", "disabled", "size2xl"] as const;
const CLASS_NAMES = [undefined, "", "consumer", "a b"] as const;

/** Every subset of the variants, as `{ name: boolean }`, in the declared order. */
const everyCombination = (): Record<
  (typeof VARIANT_NAMES)[number],
  boolean
>[] =>
  Array.from({ length: 2 ** VARIANT_NAMES.length }, (_, mask) => ({
    primary: Boolean(mask & 1),
    iconOnly: Boolean(mask & 2),
    disabled: Boolean(mask & 4),
    size2xl: Boolean(mask & 8),
  }));

describe("resolveBlock", () => {
  it("returns the root class alone when no variant is on", () => {
    expect(resolveBlock(button, {}).root.className).toBe("BHT__Button");
  });

  it("returns one modifier class per true variant, then the root class", () => {
    const { root } = resolveBlock(button, {
      primary: true,
      disabled: true,
      iconOnly: false,
    });

    expect(root.className).toBe(
      "BHT__Button--primary BHT__Button--disabled BHT__Button",
    );
  });

  it("emits the variants in the order the keys were passed", () => {
    const { root } = resolveBlock(button, { disabled: true, primary: true });

    expect(root.className).toBe(
      "BHT__Button--disabled BHT__Button--primary BHT__Button",
    );
  });

  it("places the consumer's className first", () => {
    const { root } = resolveBlock(
      button,
      { primary: true },
      { className: "consumer" },
    );

    expect(root.className).toBe("consumer BHT__Button--primary BHT__Button");
  });

  it("returns a function that gives a child's class", () => {
    const { child } = resolveBlock(button, { iconOnly: true });

    expect(child("label").className).toBe("BHT__Button__label");
  });

  it("emits camelCase variant and child keys in kebab-case", () => {
    const { root, child } = resolveBlock(button, {
      iconOnly: true,
      size2xl: true,
    });

    expect(root.className).toBe(
      "BHT__Button--icon-only BHT__Button--size2xl BHT__Button",
    );
    expect(child("laneTitle").className).toBe("BHT__Button__lane-title");
  });

  it("merges a consumer's className into a child", () => {
    const { child } = resolveBlock(button, {});

    expect(child("label", { className: "extra" }).className).toBe(
      "extra BHT__Button__label",
    );
  });

  it("does not change the variants object it is given", () => {
    const variants = Object.freeze({ primary: true });

    expect(() => resolveBlock(button, variants)).not.toThrow();
  });

  describe("for a variant or child the block does not define", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.restoreAllMocks();
    });

    it("never throws, and skips an unknown variant", () => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);

      // @ts-expect-error "nope" is not a variant, as plain JavaScript could pass it
      const { root } = resolveBlock(button, { nope: true, primary: true });

      expect(root.className).toBe("BHT__Button--primary BHT__Button");
    });

    it("skips an inherited name such as constructor", () => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);

      // @ts-expect-error "constructor" is not a variant
      const { root } = resolveBlock(button, { constructor: true });

      expect(root.className).toBe("BHT__Button");
    });

    it("still returns the child class, as getClassName does", () => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const { child } = resolveBlock(button, {});

      // @ts-expect-error "icon" is not a child, as plain JavaScript could pass it
      expect(child("icon").className).toBe("BHT__Button__icon");
    });

    it("warns in development, naming the block and the key", () => {
      vi.stubEnv("NODE_ENV", "development");
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      const { child } = resolveBlock(
        button,
        // @ts-expect-error "nope" is not a variant
        { nope: true },
      );

      // @ts-expect-error "icon" is not a child
      child("icon");

      expect(warn).toHaveBeenCalledTimes(2);
      expect(warn.mock.calls[0]?.[0]).toContain(
        'BHT__Button has no variant "nope"',
      );
      expect(warn.mock.calls[1]?.[0]).toContain(
        'BHT__Button has no child "icon"',
      );
    });

    it("does not warn when NODE_ENV is production", () => {
      vi.stubEnv("NODE_ENV", "production");
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      // @ts-expect-error "nope" is not a variant
      const { child } = resolveBlock(button, { nope: true });

      // @ts-expect-error "icon" is not a child
      child("icon");

      expect(warn).not.toHaveBeenCalled();
    });
  });

  it("works for a block with no variants and no children", () => {
    const plain = defineBlock("Plain", { opacity: 1 });

    expect(resolveBlock(plain, {}).root.className).toBe("Plain");
  });
});

describe("resolveBlock against getClassName", () => {
  it.each(
    everyCombination().flatMap((variants) =>
      CLASS_NAMES.map((className) => ({ variants, className })),
    ),
  )(
    "gives the same root class as getClassName for $variants and className $className",
    ({ variants, className }) => {
      const kebab = {
        primary: variants.primary,
        "icon-only": variants.iconOnly,
        disabled: variants.disabled,
        size2xl: variants.size2xl,
      };
      const [expected] = getClassName({
        className,
        modifiers: kebab,
        rootClass: "BHT__Button",
      });

      expect(resolveBlock(button, variants, { className }).root.className).toBe(
        expected,
      );
    },
  );

  it.each(["label", "laneTitle"] as const)(
    "gives the same child class as getClassName for %s",
    (name) => {
      const [, getChildClass] = getClassName({ rootClass: "BHT__Button" });
      const kebab = name === "laneTitle" ? "lane-title" : name;

      expect(resolveBlock(button, {}).child(name).className).toBe(
        getChildClass(kebab),
      );
    },
  );
});
