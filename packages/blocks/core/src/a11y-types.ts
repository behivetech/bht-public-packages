import type { LABEL_ROLES, ROLES } from "./a11y-keys.js";

/*
 * The types of `a11y` (contract 563, section 7), written against the contract's `types.ts`. The role lists are
 * derived from the tables in `a11y-keys.ts`, so the types and the run-time check read one list.
 */

/** The ARIA roles a definition may declare. */
export type Role = (typeof ROLES)[number];

/** Roles whose accessible name cannot come from their content: `label`, `labelledBy` or `named: true` becomes a required argument. */
export type LabelRole = (typeof LABEL_ROLES)[number];

/** State keys: allowed on the root, a child and inside a variant. */
export interface A11yState {
  disabled?: boolean;
  busy?: boolean;
  selected?: boolean;
  checked?: boolean | "mixed";
  expanded?: boolean;
  pressed?: boolean | "mixed";
  invalid?: boolean;
  required?: boolean;
  readOnly?: boolean;
  current?: boolean;
  hidden?: boolean;
}

/** Fixed values on the root or a child: the role and the structural keys, plus the state keys. */
export interface A11yFixed extends A11yState {
  role?: Role;
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  orientation?: "horizontal" | "vertical";
  live?: "off" | "polite" | "assertive";
  modal?: boolean;
  hasPopup?: boolean;
  valueMin?: number;
  valueMax?: number;
}

/** Runtime values passed to `useBlock` or `childProps`: text and ids, never in the definition. */
export interface A11yRuntime {
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  controls?: string;
  hint?: string;
  valueNow?: number;
  valueText?: string;
  /**
   * The component's word that the element gets its accessible name where it is rendered, outside these props:
   * from the library that renders it (Radix names a tab panel by its tab), from a `<label for>`, or from a prop
   * of the consumer that the renderer spreads on the element (`aria-label`, `accessibilityLabel`). It stands in
   * for `label` or `labelledBy` where a role needs a name, and writes nothing on either platform.
   */
  named?: true;
}

type RoleOf<Def> = Def extends { a11y: { role: infer R } } ? R : never;

/** Whether any of the definitions `Def` (a node, or a node and its copies under variants) has a role that needs a label. */
export type NeedsLabel<Def> = [Extract<RoleOf<Def>, LabelRole>] extends [never]
  ? false
  : true;

/**
 * How a node whose role needs a name gets it: its text (`label`), the id of the element that names it
 * (`labelledBy`), or `named: true`, when the element takes its name outside the props a block gives.
 */
export type A11yName =
  { label: string } | { labelledBy: string } | { named: true };

/**
 * The runtime `a11y` a node takes: required, with `label`, `labelledBy` or `named: true`, when its role needs a
 * name, else optional. Roles are read from the node's definition, so a type error is what an unnamed `dialog` is.
 */
export type A11yInput<Def> =
  NeedsLabel<Def> extends true
    ? { a11y: A11yRuntime & A11yName }
    : { a11y?: A11yRuntime };
