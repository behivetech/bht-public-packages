/*
 * The accessibility vocabulary (contract 563, section 7): the keys of `a11y`, the roles, which roles need a
 * label and which are interactive, and what each key becomes on the web and on native. One table, read by
 * `defineBlock` and the types here, by the renderers' mapping and by the builder's checks
 * (`@behivetech/blocks.builder`), so what the types accept, what the props carry and what the build checks
 * cannot drift apart.
 */

/** The ARIA roles a definition may declare (contract 7.2); the types derive `Role` from this list. */
export const ROLES = [
  "alert",
  "alertdialog",
  "article",
  "banner",
  "button",
  "cell",
  "checkbox",
  "columnheader",
  "combobox",
  "complementary",
  "contentinfo",
  "dialog",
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
  "menu",
  "menubar",
  "menuitem",
  "meter",
  "navigation",
  "none",
  "option",
  "progressbar",
  "radio",
  "radiogroup",
  "region",
  "row",
  "rowheader",
  "scrollbar",
  "searchbox",
  "separator",
  "slider",
  "spinbutton",
  "status",
  "switch",
  "tab",
  "table",
  "tablist",
  "tabpanel",
  "textbox",
  "timer",
  "toolbar",
  "tooltip",
  "tree",
  "treeitem",
] as const;

/** Roles whose accessible name cannot come from their content: `label`, `labelledBy` or `named: true` is then a required argument (contract 7.2). */
export const LABEL_ROLES = [
  "alertdialog",
  "combobox",
  "dialog",
  "form",
  "grid",
  "img",
  "menu",
  "menubar",
  "meter",
  "progressbar",
  "radiogroup",
  "region",
  "scrollbar",
  "searchbox",
  "slider",
  "spinbutton",
  "table",
  "tablist",
  "tabpanel",
  "textbox",
  "toolbar",
  "tree",
] as const;

/** The roles of an element a person operates: each needs a visible focus style and a target of a usable size (contract 7.4). */
export const INTERACTIVE_ROLES: readonly string[] = [
  "button",
  "link",
  "checkbox",
  "radio",
  "switch",
  "tab",
  "menuitem",
  "option",
  "slider",
  "spinbutton",
  "textbox",
  "searchbox",
  "combobox",
  "treeitem",
];

/** Roles an HTML element implies, so the web leaves `role` out and the DOM stays what it is today (contract D15). */
export const IMPLICIT_WEB_ROLES: readonly string[] = [
  "button",
  "link",
  "checkbox",
  "radio",
  "heading",
  "img",
  "list",
  "listitem",
  "navigation",
  "main",
  "banner",
  "contentinfo",
  "form",
  "table",
  "row",
  "cell",
  "columnheader",
  "rowheader",
  "separator",
  "searchbox",
  "slider",
  "spinbutton",
  "progressbar",
  "option",
  "textbox",
  "article",
  "complementary",
  "meter",
  "group",
];

/** The state keys: allowed on the root, a child and, alone, inside a variant (contract D14). */
export const A11Y_STATE_KEYS = [
  "disabled",
  "busy",
  "selected",
  "checked",
  "expanded",
  "pressed",
  "invalid",
  "required",
  "readOnly",
  "current",
  "hidden",
] as const;

/** The other keys of a fixed `a11y`: the role and the structural values, on the root or a child. */
export const A11Y_STRUCTURE_KEYS = [
  "role",
  "level",
  "orientation",
  "live",
  "modal",
  "hasPopup",
  "valueMin",
  "valueMax",
] as const;

/** The runtime keys: text and ids, passed to `useBlock` or `childProps` and never written in a definition (contract 7.1). */
export const A11Y_RUNTIME_KEYS = [
  "label",
  "labelledBy",
  "describedBy",
  "controls",
  "hint",
  "valueNow",
  "valueText",
] as const;

/**
 * The runtime key that is neither text nor an id (contract 7.2, amended 2026-11-22): `named: true`, given to
 * `useBlock` or `childProps`, is the component's word that the element gets its accessible name where it is
 * rendered, outside the props a block gives: from the library that renders it (Radix names a tab panel by its
 * tab), from a `<label for>`, or from a prop of the consumer that the renderer spreads on it (`aria-label`,
 * `accessibilityLabel`). It satisfies the name a role of `LABEL_ROLES` requires, and is written on neither
 * platform.
 */
export const A11Y_NAMED_KEY = "named";

/** The state each variant name stands for (contract 7.3): a variant of this name must set the key, so the look cannot go unannounced. */
export const VARIANT_STATE_KEYS: Readonly<
  Record<string, (typeof A11Y_STATE_KEYS)[number]>
> = {
  disabled: "disabled",
  busy: "busy",
  loading: "busy",
  selected: "selected",
  checked: "checked",
  expanded: "expanded",
  pressed: "pressed",
  invalid: "invalid",
  required: "required",
  readOnly: "readOnly",
  current: "current",
  hidden: "hidden",
};

/**
 * The keys with no prop on native (contract 7.1, D16): they are reported by the build and not emitted. Checked
 * against React Native 0.88.1, the version Expo SDK 58 pins (#570): none of them has a prop there.
 */
export const NATIVE_UNSUPPORTED_KEYS: readonly string[] = [
  "pressed",
  "invalid",
  "required",
  "readOnly",
  "current",
  "level",
  "orientation",
  "hasPopup",
  "describedBy",
  "controls",
];

/**
 * The roles React Native's `role` prop does not accept (0.88.1 has no `textbox`: a `TextInput` carries its own
 * role), which native leaves out and the build reports (#570 amended contract 7.1).
 */
export const NATIVE_UNSUPPORTED_ROLES: readonly string[] = ["textbox"];

/** The web attribute of each key (contract 7.1); `role` is the `role` attribute and is written apart. */
export const ARIA_ATTRIBUTES: Readonly<Record<string, string>> = {
  hidden: "aria-hidden",
  disabled: "aria-disabled",
  busy: "aria-busy",
  selected: "aria-selected",
  checked: "aria-checked",
  expanded: "aria-expanded",
  pressed: "aria-pressed",
  invalid: "aria-invalid",
  required: "aria-required",
  readOnly: "aria-readonly",
  current: "aria-current",
  level: "aria-level",
  orientation: "aria-orientation",
  live: "aria-live",
  modal: "aria-modal",
  hasPopup: "aria-haspopup",
  valueMin: "aria-valuemin",
  valueMax: "aria-valuemax",
  label: "aria-label",
  labelledBy: "aria-labelledby",
  describedBy: "aria-describedby",
  controls: "aria-controls",
  hint: "aria-description",
  valueNow: "aria-valuenow",
  valueText: "aria-valuetext",
};
