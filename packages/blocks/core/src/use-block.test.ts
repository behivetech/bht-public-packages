import { describe, expect, it } from "vitest";
import { defineBlock } from "./define-block.js";
import { resolveBlock } from "./resolve-block.js";
import { useBlock } from "./use-block.js";

const button = defineBlock("BHT__Button", {
  children: { label: { fontWeight: "600" } },
  variants: {
    primary: { opacity: 1 },
    iconOnly: { paddingInline: 0, children: { label: { opacity: 0 } } },
  },
});

describe("useBlock on the web", () => {
  it("returns the root's props and a function for a child's", () => {
    const [rootProps, childProps] = useBlock(button, { primary: true });

    expect(rootProps).toEqual({
      className: "BHT__Button--primary BHT__Button",
    });
    expect(childProps("label")).toEqual({ className: "BHT__Button__label" });
  });

  it("returns what resolveBlock returns", () => {
    const [rootProps, childProps] = useBlock(
      button,
      { iconOnly: true },
      { className: "extra" },
    );
    const { root, child } = resolveBlock(
      button,
      { iconOnly: true },
      { className: "extra" },
    );

    expect(rootProps).toEqual(root);
    expect(childProps("label")).toEqual(child("label"));
  });

  it("merges a className given to childProps in front of the child's class, and keeps a variant's children (#578)", () => {
    const [, childProps] = useBlock(button, { iconOnly: true });

    expect(childProps("label", { className: "column" })).toEqual({
      className: "column BHT__Button__label",
    });
    expect(childProps("label", { className: undefined })).toEqual({
      className: "BHT__Button__label",
    });
  });

  it("merges the className ahead of an override block's child class (#578)", () => {
    const brand = defineBlock("BrandButton", {
      children: { label: { opacity: 1 } },
    });
    const [, childProps] = useBlock(button, {}, { styles: brand });

    expect(childProps("label", { className: "column" }).className).toBe(
      "column BHT__Button__label BrandButton__label",
    );
  });

  it("accepts the position of the root and of a child, and ignores it: one renderer, both platforms", () => {
    const list = defineBlock("BHT__WebList", {
      nth: { first: { opacity: 1 } },
      children: { row: { nth: { notFirst: { borderTopWidth: 1 } } } },
    });
    const at = { index: 1, count: 3 };
    const [plain, plainChild] = useBlock(list, {});
    const [rootProps, childProps] = useBlock(list, {}, { position: at });

    expect(rootProps).toEqual(plain);
    expect(childProps("row", { position: at })).toEqual(
      plainChild("row", { position: at }),
    );
    expect(childProps("row", { position: at })).toEqual({
      className: "BHT__WebList__row",
    });
  });
});
