import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { defineBlock } from "./define-block.js";
import { resolveBlock } from "./resolve-block.js";
import { useBlock } from "./use-block.js";

const button = defineBlock("BHT__Button", {
  a11y: { role: "button" },
  children: {
    label: { fontWeight: "600" },
    spinner: { a11y: { hidden: true } },
  },
  variants: {
    disabled: { opacity: 0.45, a11y: { disabled: true } },
    loading: { a11y: { busy: true } },
    selected: { a11y: { selected: true } },
    quiet: { opacity: 0.8, a11y: { disabled: false } },
    iconOnly: { children: { label: { opacity: 0 } } },
  },
});

const dialog = defineBlock("BHT__Dialog", {
  a11y: { role: "dialog", modal: true },
  children: {
    level: { a11y: { role: "slider", valueMin: 0, valueMax: 10 } },
    heading: { a11y: { role: "heading", level: 2 } },
  },
});

// two roles that are valid only with a name, which their elements get where they are rendered
const combobox = defineBlock("BHT__Combobox", {
  a11y: { role: "combobox" },
  children: { panel: { a11y: { role: "tabpanel" } } },
  variants: { open: { a11y: { expanded: true } } },
});

describe("accessibility on the web", () => {
  it("puts the attribute of a variant that is on on the root, and none for a variant that is off", () => {
    const on = resolveBlock(button, { disabled: true }).root;
    const off = resolveBlock(button, { disabled: false }).root;

    expect(on["aria-disabled"]).toBe("true");
    expect(off).not.toHaveProperty("aria-disabled");
  });

  it('renders aria-disabled="true" in the markup of the root for a disabled variant', () => {
    const Demo = () => {
      const [rootProps] = useBlock(button, { disabled: true });

      return <button {...rootProps} />;
    };

    expect(renderToStaticMarkup(<Demo />)).toBe(
      '<button class="BHT__Button--disabled BHT__Button" aria-disabled="true"></button>',
    );
  });

  it("hides a child that declares hidden from assistive technology", () => {
    const { child } = resolveBlock(button, {});

    expect(child("spinner")["aria-hidden"]).toBe("true");
    expect(child("label")).not.toHaveProperty("aria-hidden");
  });

  it("leaves role out when an HTML element implies it, and writes it when none does", () => {
    const { root, child } = resolveBlock(
      dialog,
      {},
      { a11y: { label: "Settings" } },
    );

    expect(resolveBlock(button, {}).root).not.toHaveProperty("role");
    expect(root.role).toBe("dialog");
    expect(root["aria-modal"]).toBe("true");
    expect(child("heading")).not.toHaveProperty("role");
    expect(child("heading")["aria-level"]).toBe(2);
    expect(child("level", { a11y: { label: "Volume" } }).role).toBeUndefined();
  });

  it("merges the root's fixed values, then each active variant in the order the variants are written, then the runtime values", () => {
    const merged = (variants: Record<string, boolean>, label?: string) =>
      resolveBlock(button, variants as never, { a11y: { label } }).root;

    // `quiet` is written after `disabled`: it wins whichever order the call lists them
    expect(merged({ quiet: true, disabled: true })["aria-disabled"]).toBe(
      "false",
    );
    expect(merged({ disabled: true, quiet: true })["aria-disabled"]).toBe(
      "false",
    );
    expect(merged({ disabled: true })["aria-disabled"]).toBe("true");
    expect(merged({}, "Save")["aria-label"]).toBe("Save");
    expect(merged({}, undefined)).not.toHaveProperty("aria-label");
  });

  it("takes a child's runtime values over its own, and cannot change a role at run time", () => {
    const { child } = resolveBlock(dialog, {});
    const props = child("level", {
      a11y: {
        label: "Volume",
        valueNow: 4,
        valueText: "four",
        role: "tooltip",
      } as never,
    });

    // a slider is implied by <input type="range">, so no role is written; the runtime "tooltip" is ignored
    expect(props.role).toBeUndefined();
    expect(props["aria-label"]).toBe("Volume");
    expect(props["aria-valuenow"]).toBe(4);
    expect(props["aria-valuetext"]).toBe("four");
    expect(props["aria-valuemin"]).toBe(0);
    expect(props["aria-valuemax"]).toBe(10);
  });

  it("carries the label of useBlock's options on the root, beside the class", () => {
    const [rootProps] = useBlock(
      dialog,
      {},
      { className: "mine", a11y: { labelledBy: "title-1" } },
    );

    expect(rootProps).toEqual({
      className: "mine BHT__Dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "title-1",
    });
  });

  it("emits nothing for a block that declares no accessibility", () => {
    const plain = defineBlock("BHT__Plain", { opacity: 1 });

    expect(resolveBlock(plain, {}).root).toEqual({ className: "BHT__Plain" });
  });

  it("writes the role and nothing for `named`, the renderer's word that the element is named where it is rendered", () => {
    const [rootProps, childProps] = useBlock(
      combobox,
      { open: true },
      { className: "mine", a11y: { named: true } },
    );

    expect(rootProps).toEqual({
      className: "mine BHT__Combobox--open BHT__Combobox",
      role: "combobox",
      "aria-expanded": "true",
    });
    expect(childProps("panel", { a11y: { named: true } })).toEqual({
      className: "BHT__Combobox__panel",
      role: "tabpanel",
    });
  });

  it("keeps the other runtime values that come with `named`", () => {
    const { root } = resolveBlock(
      combobox,
      {},
      { a11y: { named: true, controls: "list-1", hint: "Opens a list" } },
    );

    expect(root).toEqual({
      className: "BHT__Combobox",
      role: "combobox",
      "aria-controls": "list-1",
      "aria-description": "Opens a list",
    });
  });
});
