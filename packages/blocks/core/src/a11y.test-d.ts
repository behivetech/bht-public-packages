import { describe, it } from "vitest";
import { defineBlock } from "./define-block.js";
import { useBlock } from "./use-block.js";
import { useBlock as useNativeBlock } from "./use-block.native.js";

const named = defineBlock("BHT__Named", {
  a11y: { role: "dialog" },
  children: {
    title: { a11y: { role: "heading" } },
    volume: { a11y: { role: "slider" } },
    photo: {},
  },
  variants: {
    withPhoto: { children: { photo: { a11y: { role: "img" } } } },
  },
});
// the two roles Select and TabPanel declare: each is valid only with a name
const tabs = defineBlock("BHT__Tabs", {
  a11y: { role: "combobox" },
  children: { panel: { a11y: { role: "tabpanel" } } },
});
const plain = defineBlock("BHT__Plain", {
  a11y: { role: "button" },
  children: { label: {} },
});

describe("a role that needs a label makes the label a required argument", () => {
  it("on the root, for useBlock on the web and on native", () => {
    useBlock(named, {}, { a11y: { label: "Settings" } });
    useBlock(named, {}, { a11y: { labelledBy: "title-1" } });
    useNativeBlock(named, {}, { a11y: { label: "Settings" } });
    // @ts-expect-error a dialog is not named by its content: no options at all
    useBlock(named, {});
    // @ts-expect-error options without an a11y label
    useBlock(named, {}, { className: "mine" });
    // @ts-expect-error an a11y with neither a label nor labelledBy
    useBlock(named, {}, { a11y: { hint: "Closes" } });
    // @ts-expect-error the same on native
    useNativeBlock(named, {});
  });

  it("on a child, for childProps, also when only a variant gives the child that role", () => {
    const [, childProps] = useBlock(named, {}, { a11y: { label: "Settings" } });

    childProps("volume", { a11y: { label: "Volume" } });
    childProps("photo", { a11y: { label: "A photo" } });
    // @ts-expect-error a slider needs a label
    childProps("volume");
    // @ts-expect-error a photo is an img under withPhoto: it needs a label too
    childProps("photo");
  });

  it("takes `named: true` in place of a label, for an element that is named where it is rendered", () => {
    const [, childProps] = useBlock(named, {}, { a11y: { named: true } });

    useNativeBlock(named, {}, { a11y: { named: true } });
    useBlock(tabs, {}, { a11y: { named: true } })[1]("panel", {
      a11y: { named: true },
    });
    childProps("volume", { a11y: { named: true, hint: "0 to 10" } });
    childProps("photo", { a11y: { named: true } });
    // @ts-expect-error `named` is `true` or left out: `false` names nothing
    useBlock(named, {}, { a11y: { named: false } });
    // @ts-expect-error the same on native
    useNativeBlock(named, {}, { a11y: { named: false } });
    // @ts-expect-error the same on a child
    childProps("volume", { a11y: { named: false } });
    // @ts-expect-error a combobox still needs a name: the role alone is not one
    useBlock(tabs, {});
    // @ts-expect-error and so does a tabpanel
    useBlock(tabs, {}, { a11y: { named: true } })[1]("panel");
  });

  it("refuses `named` in a definition: it is said where the element renders", () => {
    // @ts-expect-error `named` is a runtime key
    defineBlock("BHT__Wrong", { a11y: { role: "tabpanel", named: true } });
  });

  it("not for a role that its content names", () => {
    const [, childProps] = useBlock(plain, {});

    useBlock(plain, {}, { a11y: { label: "Save" } });
    childProps("label");
    childProps("label", { a11y: { hint: "Saves the draft" } });
    useBlock(named, {}, { a11y: { label: "x" } })[1]("title");
  });
});
