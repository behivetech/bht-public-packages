import { createNativeBlock } from "../native-runtime.js";
import type { NativePayload } from "../native-types.js";
import type { Block } from "../types.js";

/**
 * What the builder writes for a block that declares accessibility, by hand: a dialog root, a hidden icon, a
 * slider child that needs a label, and three variants that are states. Only the `structure` carries `a11y`:
 * the styles are not what these tests read.
 */
export type NativeA11yBlock = Block<
  "BHT__NativeA11y",
  {
    a11y: { role: "dialog"; modal: true };
    children: {
      icon: { a11y: { hidden: true } };
      level: { a11y: { role: "slider"; valueMin: 0; valueMax: 10 } };
      title: { a11y: { role: "heading" } };
    };
    variants: {
      disabled: { a11y: { disabled: true } };
      loading: { a11y: { busy: true } };
      selected: { a11y: { selected: true; checked: "mixed" } };
      compact: object;
    };
  }
>;

const sheet = { root: { opacity: 1 } };

export const nativeA11y = createNativeBlock<NativeA11yBlock>(
  "BHT__NativeA11y",
  {
    structure: {
      a11y: { role: "dialog", modal: true },
      children: {
        icon: { a11y: { hidden: true } },
        level: { a11y: { role: "slider", valueMin: 0, valueMax: 10 } },
        title: { a11y: { role: "heading" } },
      },
      variants: {
        disabled: { a11y: { disabled: true } },
        loading: { a11y: { busy: true } },
        selected: { a11y: { selected: true, checked: "mixed" } },
        compact: {},
      },
    },
    sheets: { light: sheet, dark: sheet },
    plan: {
      root: [{ key: "root" }],
      children: { icon: [], level: [], title: [] },
    },
  } satisfies NativePayload<NativeA11yBlock>,
);
