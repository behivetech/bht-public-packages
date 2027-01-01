import { afterEach, describe, expect, it, vi } from "vitest";
import { defineBlock } from "./define-block.js";
import { resolveBlock } from "./resolve-block.js";
import { useBlock } from "./use-block.js";

const button = defineBlock("BHT__Button", {
  children: { label: { fontWeight: "600" }, icon: { opacity: 1 } },
  variants: {
    primary: { opacity: 1 },
    iconOnly: { paddingInline: 0, children: { label: { opacity: 0 } } },
  },
});

const brand = defineBlock("Brand", {
  children: { label: { fontWeight: "700" } },
  variants: { primary: { opacity: 0.9, children: { label: {} } } },
});

afterEach(() => vi.restoreAllMocks());

describe("the styles override on the web", () => {
  it("adds the override's root class, and its class on each child it declares", () => {
    const [rootProps, childProps] = useBlock(button, {}, { styles: brand });

    expect(rootProps.className).toBe("BHT__Button Brand");
    expect(childProps("label").className).toBe(
      "BHT__Button__label Brand__label",
    );
    expect(childProps("icon").className).toBe("BHT__Button__icon");
  });

  it("turns on the override's variant when the same variant is on in the block", () => {
    const { root } = resolveBlock(button, { primary: true }, { styles: brand });

    expect(root.className).toBe(
      "BHT__Button--primary BHT__Button Brand--primary Brand",
    );
  });

  it("skips a variant the override does not declare, without a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { root } = resolveBlock(
      button,
      { iconOnly: true },
      { styles: brand },
    );

    expect(root.className).toBe("BHT__Button--icon-only BHT__Button Brand");
    expect(warn).not.toHaveBeenCalled();
  });

  it("applies both styles and className, the consumer's class first", () => {
    const [rootProps] = useBlock(
      button,
      {},
      { className: "consumer", styles: brand },
    );

    expect(rootProps.className).toBe("consumer BHT__Button Brand");
  });

  it("hands back classes only: no inline style reaches the element", () => {
    const [rootProps, childProps] = useBlock(
      button,
      { primary: true },
      { styles: brand },
    );

    expect(Object.keys(rootProps)).toEqual(["className"]);
    expect(Object.keys(childProps("label"))).toEqual(["className"]);
  });

  it("is unchanged when no styles are given", () => {
    expect(resolveBlock(button, { primary: true }).root.className).toBe(
      "BHT__Button--primary BHT__Button",
    );
  });

  it("skips a block of the block's own name, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { root, child } = resolveBlock(button, {}, { styles: button });

    expect(root.className).toBe("BHT__Button");
    expect(child("label").className).toBe("BHT__Button__label");
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("same name as its styles"),
    );
  });
});
