import { NATIVE_UNSUPPORTED_ROLES } from "./a11y-keys.js";
import type { A11yValues } from "./a11y-merge.js";
import type { Role } from "./a11y-types.js";

/** The accessibility props of a native node (React Native 0.88.1, contract 7.1). */
export interface NativeA11y {
  /** The roles React Native has: every role but `textbox`, which a `TextInput` carries itself. Typed as its `Role`, so the props spread on a `View`, `Text` or `Pressable`. */
  readonly role?: Exclude<Role, "textbox">;
  readonly accessibilityState?: Readonly<
    Record<string, boolean | "mixed" | undefined>
  >;
  readonly accessibilityValue?: Readonly<Record<string, number | string>>;
  readonly accessibilityLabel?: string;
  readonly accessibilityLabelledBy?: string;
  readonly accessibilityHint?: string;
  readonly accessibilityElementsHidden?: boolean;
  readonly importantForAccessibility?: "no-hide-descendants";
  readonly accessibilityLiveRegion?: "none" | "polite" | "assertive";
  readonly accessibilityViewIsModal?: boolean;
}

/** The props that take a key's value as it is. */
const DIRECT: Readonly<Record<string, string>> = {
  label: "accessibilityLabel",
  labelledBy: "accessibilityLabelledBy",
  hint: "accessibilityHint",
  modal: "accessibilityViewIsModal",
};

/** The keys of `accessibilityState`. */
const STATE: Readonly<Record<string, string>> = {
  disabled: "disabled",
  busy: "busy",
  selected: "selected",
  checked: "checked",
  expanded: "expanded",
};

/** The keys of `accessibilityValue`. */
const VALUE: Readonly<Record<string, string>> = {
  valueMin: "min",
  valueMax: "max",
  valueNow: "now",
  valueText: "text",
};

/** The entries of `map` whose key is set in `values`, as `[prop, value]`. */
const picked = (
  values: A11yValues,
  map: Readonly<Record<string, string>>,
): Array<readonly [string, unknown]> =>
  Object.entries(map).flatMap(([key, prop]) =>
    values[key] === undefined ? [] : [[prop, values[key]] as const],
  );

/** The prop `picked` entries make, or nothing when there are none (an empty object would be a prop with no content). */
const groupOf = (
  entries: Array<readonly [string, unknown]>,
  prop: string,
): Array<readonly [string, unknown]> =>
  entries.length > 0 ? [[prop, Object.fromEntries(entries)]] : [];

/** The role, unless React Native's `role` does not have it (`textbox`: a `TextInput` carries its own). */
const roleOf = (role: unknown): Array<readonly [string, unknown]> =>
  typeof role === "string" && !NATIVE_UNSUPPORTED_ROLES.includes(role)
    ? [["role", role]]
    : [];

/** `hidden` is two props, one per platform; `live: "off"` is `"none"` on native. */
const specialOf = (values: A11yValues): Array<readonly [string, unknown]> => [
  ...(values.hidden === true
    ? [
        ["accessibilityElementsHidden", true] as const,
        ["importantForAccessibility", "no-hide-descendants"] as const,
      ]
    : []),
  ...(typeof values.live === "string"
    ? [
        [
          "accessibilityLiveRegion",
          values.live === "off" ? "none" : values.live,
        ] as const,
      ]
    : []),
];

/**
 * The native props of merged accessibility values (contract 7.1): the role, `accessibilityState`,
 * `accessibilityValue`, the label, the hint and the rest of the table. A key with no prop on native
 * (`pressed`, `invalid`, `describedBy`, ...) is not emitted: the build reports it (contract D16).
 *
 * @param values The merged values of one node (`a11yOf`).
 */
export const nativeA11y = (values: A11yValues): NativeA11y =>
  Object.fromEntries([
    ...roleOf(values.role),
    ...groupOf(picked(values, STATE), "accessibilityState"),
    ...groupOf(picked(values, VALUE), "accessibilityValue"),
    ...picked(values, DIRECT),
    ...specialOf(values),
  ]) as NativeA11y;
