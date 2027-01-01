import { ARIA_ATTRIBUTES, IMPLICIT_WEB_ROLES } from "./a11y-keys.js";
import type { A11yValues } from "./a11y-merge.js";
import type { WebProps } from "./types.js";

/** What a node's accessibility becomes on the web: the `role` attribute and the `aria-*` attributes. */
export type WebA11y = Omit<WebProps, "className">;

/**
 * One attribute's value: a number stays a number (`aria-valuenow`, `aria-level`), text stays text, a boolean is
 * the string the DOM holds (`"true"`, `"false"`). `hidden: false` is no attribute at all, and an empty text
 * (a `label` of `""`) is none either.
 */
const valueOf = (key: string, value: unknown): string | number | undefined => {
  let result: string | number | undefined;

  if (
    typeof value === "number" ||
    (typeof value === "string" && value !== "")
  ) {
    result = value;
  } else if (typeof value === "boolean") {
    result = key === "hidden" && !value ? undefined : String(value);
  }

  return result;
};

/**
 * The web attributes of merged accessibility values (contract 7.1): `aria-*` for each key that is set, and `role`
 * unless an HTML element implies it, so the DOM equals today's (contract D15: the renderer renders that element).
 *
 * @param values The merged values of one node (`a11yOf`).
 */
export const webA11y = (values: A11yValues): WebA11y => {
  const { role } = values;
  const attributes = Object.entries(ARIA_ATTRIBUTES).flatMap(
    ([key, attribute]) => {
      const value = valueOf(key, values[key]);

      return value === undefined ? [] : [[attribute, value] as const];
    },
  );
  const fixed =
    typeof role === "string" && !IMPLICIT_WEB_ROLES.includes(role)
      ? [["role", role] as const]
      : [];

  return Object.fromEntries([...fixed, ...attributes]) as WebA11y;
};
