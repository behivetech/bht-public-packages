import { describe, expect, it } from "vitest";
import {
  A11Y_RUNTIME_KEYS,
  A11Y_STATE_KEYS,
  A11Y_STRUCTURE_KEYS,
  NATIVE_UNSUPPORTED_KEYS,
  NATIVE_UNSUPPORTED_ROLES,
  ROLES,
} from "./a11y-keys.js";
import { nativeA11y } from "./a11y-native.js";
import { UNIVERSAL_STYLE_KEYS } from "./style-keys.js";

/*
 * What the table of contract 7.1 is checked against (#570): the accessibility props of React Native 0.88.1, the
 * version of Expo SDK 58 (named in the contract's open question 1; the workspace catalog has no `react-native`
 * or `expo` entry yet, and the playground, #569, pins it when it lands), read from its source,
 * `Libraries/Components/View/ViewAccessibility.js` (`AccessibilityProps`, `AccessibilityState`,
 * `AccessibilityValue`, `Role`) and `Libraries/StyleSheet/StyleSheetTypes.js` (the outline properties).
 * React Native is not installed in this package (an optional peer), so the lists are a hand transcription: they
 * fail when our code changes, not when React Native does. When the pin moves, read the new source and change
 * them with the table.
 */
const RN_VIEW_PROPS = [
  "accessibilityElementsHidden",
  "accessibilityHint",
  "accessibilityLabel",
  "accessibilityLabelledBy",
  "accessibilityLiveRegion",
  "accessibilityState",
  "accessibilityValue",
  "accessibilityViewIsModal",
  "importantForAccessibility",
  "role",
];
const RN_STATE_KEYS = ["busy", "checked", "disabled", "expanded", "selected"];
const RN_VALUE_KEYS = ["max", "min", "now", "text"];
const RN_ROLES = [
  "alert",
  "alertdialog",
  "application",
  "article",
  "banner",
  "button",
  "cell",
  "checkbox",
  "columnheader",
  "combobox",
  "complementary",
  "contentinfo",
  "definition",
  "dialog",
  "directory",
  "document",
  "feed",
  "figure",
  "form",
  "grid",
  "group",
  "heading",
  "img",
  "link",
  "list",
  "listitem",
  "log",
  "main",
  "marquee",
  "math",
  "menu",
  "menubar",
  "menuitem",
  "meter",
  "navigation",
  "none",
  "note",
  "option",
  "presentation",
  "progressbar",
  "radio",
  "radiogroup",
  "region",
  "row",
  "rowgroup",
  "rowheader",
  "scrollbar",
  "searchbox",
  "separator",
  "slider",
  "spinbutton",
  "status",
  "summary",
  "switch",
  "tab",
  "table",
  "tablist",
  "tabpanel",
  "term",
  "timer",
  "toolbar",
  "tooltip",
  "tree",
  "treegrid",
  "treeitem",
];

/** The merged values with every key of `a11y` set to a value that is valid for it. */
const everyKey = (role: string) => ({
  ...Object.fromEntries(A11Y_STATE_KEYS.map((key) => [key, true])),
  role,
  level: 2,
  orientation: "vertical",
  live: "polite",
  modal: true,
  hasPopup: true,
  valueMin: 0,
  valueMax: 10,
  label: "x",
  labelledBy: "x",
  describedBy: "x",
  controls: "x",
  hint: "x",
  valueNow: 4,
  valueText: "four",
});

describe("the native column of the accessibility table, against React Native 0.88.1", () => {
  it("emits only props that exist on a View", () => {
    const props = nativeA11y(everyKey("dialog"));

    expect(
      Object.keys(props).filter((key) => !RN_VIEW_PROPS.includes(key)),
    ).toEqual([]);
    expect(
      Object.keys(props.accessibilityState ?? {}).filter(
        (key) => !RN_STATE_KEYS.includes(key),
      ),
    ).toEqual([]);
    expect(
      Object.keys(props.accessibilityValue ?? {}).filter(
        (key) => !RN_VALUE_KEYS.includes(key),
      ),
    ).toEqual([]);
  });

  it("has a prop for every key except the ones the table lists as having none", () => {
    const keys = [
      ...A11Y_STATE_KEYS,
      ...A11Y_STRUCTURE_KEYS,
      ...A11Y_RUNTIME_KEYS,
    ].filter((key) => key !== "role");
    const without = keys.filter((key) => {
      const values = everyKey("none");

      return (
        Object.keys(nativeA11y({ [key]: values[key as keyof typeof values] }))
          .length === 0
      );
    });

    expect(without.sort()).toEqual([...NATIVE_UNSUPPORTED_KEYS].sort());
  });

  it("gives React Native only roles its role prop accepts, and leaves out the one it does not have", () => {
    const emitted = ROLES.filter((role) => nativeA11y({ role }).role === role);

    expect(emitted.filter((role) => !RN_ROLES.includes(role))).toEqual([]);
    expect(ROLES.filter((role) => !emitted.includes(role))).toEqual([
      ...NATIVE_UNSUPPORTED_ROLES,
    ]);
    expect(
      NATIVE_UNSUPPORTED_ROLES.filter((role) => RN_ROLES.includes(role)),
    ).toEqual([]);
  });

  it("keeps the outline properties in the universal set: they exist on React Native's View style on both platforms", () => {
    // 0.88.1: StyleSheetTypes.js lists them; iOS draws them in RCTViewComponentView (an outline layer) and
    // Android in ViewProps.kt with OutlineStyle.kt, so Button's native focus ring stays an outline (contract open question 4)
    expect(UNIVERSAL_STYLE_KEYS).toEqual(
      expect.arrayContaining([
        "outlineWidth",
        "outlineStyle",
        "outlineColor",
        "outlineOffset",
      ]),
    );
  });
});
