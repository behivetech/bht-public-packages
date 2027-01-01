import { describe, expect, it, vi } from "vitest";
import { defineBlock } from "./define-block.js";
import { resolveBlock as resolveWeb } from "./resolve-block.js";
import { nativeA11y as block } from "./__fixtures__/native-a11y.js";
import { nativeA11y } from "./a11y-native.js";
import { resolveBlock } from "./resolve-block.native.js";

const webBlock = defineBlock("BHT__Web", { a11y: { role: "dialog" } });

describe("accessibility on native", () => {
  it("maps the variants that are on to the root's accessibility state", () => {
    const on = resolveBlock(block, { disabled: true, loading: true }).root;
    const off = resolveBlock(block, {}).root;

    expect(on.accessibilityState).toEqual({ disabled: true, busy: true });
    expect(off).not.toHaveProperty("accessibilityState");
    expect(on.role).toBe("dialog");
    expect(on.accessibilityViewIsModal).toBe(true);
  });

  it("hides a child that declares hidden from assistive technology", () => {
    const { child } = resolveBlock(block, {});

    expect(child("icon")).toMatchObject({
      accessibilityElementsHidden: true,
      importantForAccessibility: "no-hide-descendants",
    });
    expect(child("title")).not.toHaveProperty("accessibilityElementsHidden");
  });

  it("merges the runtime values over the fixed ones and maps them to the props of the table", () => {
    const { root, child } = resolveBlock(
      block,
      { selected: true },
      { a11y: { label: "Settings", hint: "Closes on swipe" } },
    );
    const level = child("level", {
      a11y: { label: "Volume", valueNow: 4, valueText: "four" },
    });

    expect(root).toMatchObject({
      accessibilityLabel: "Settings",
      accessibilityHint: "Closes on swipe",
      accessibilityState: { selected: true, checked: "mixed" },
    });
    expect(level).toMatchObject({
      role: "slider",
      accessibilityLabel: "Volume",
      accessibilityValue: { min: 0, max: 10, now: 4, text: "four" },
    });
  });

  it("treats an empty or blank label as missing on both platforms, and says so in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { root, child } = resolveBlock(block, {}, { a11y: { label: "  " } });
    const web = resolveWeb(webBlock, {}, { a11y: { label: "" } }).root;

    expect(root).not.toHaveProperty("accessibilityLabel");
    expect(child("level", { a11y: { label: "" } })).not.toHaveProperty(
      "accessibilityLabel",
    );
    expect(web).not.toHaveProperty("aria-label");
    expect(warn).toHaveBeenCalled();
  });

  it("writes no prop for `named`, and keeps the values that come with it", () => {
    const { root, child } = resolveBlock(
      block,
      {},
      { a11y: { named: true, hint: "Closes on swipe" } },
    );

    expect(root).toMatchObject({
      role: "dialog",
      accessibilityHint: "Closes on swipe",
    });
    expect(root).not.toHaveProperty("named");
    expect(root).not.toHaveProperty("accessibilityLabel");
    expect(child("level", { a11y: { named: true } })).not.toHaveProperty(
      "named",
    );
    expect(nativeA11y({ role: "tabpanel", named: true })).toEqual({
      role: "tabpanel",
    });
  });

  it("leaves out the keys React Native has no prop for, and the role it does not have", () => {
    const props = nativeA11y({
      role: "textbox",
      pressed: true,
      invalid: true,
      required: true,
      readOnly: true,
      current: true,
      level: 2,
      orientation: "vertical",
      hasPopup: true,
      describedBy: "x",
      controls: "y",
      live: "off",
    });

    expect(props).toEqual({ accessibilityLiveRegion: "none" });
  });
});
