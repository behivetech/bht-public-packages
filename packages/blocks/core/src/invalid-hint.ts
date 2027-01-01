/**
 * The accessibility hint of a native control that can be invalid. React Native has no invalid state to set
 * (0.88.1: `accessibilityState` holds `disabled`, `selected`, `checked`, `busy` and `expanded`, and there is no
 * `aria-invalid`), so the control says it in its hint: the one text a screen reader reads after the name, the role
 * and the state without replacing any of them. The label comes first, then the hint the caller passed.
 *
 * @param invalid Whether the control is invalid now.
 * @param label What a screen reader says for it, already translated (the component's `invalidLabel`).
 * @param hint The `accessibilityHint` the caller passed, if any.
 * @returns The hint to set, or `undefined` for none.
 * @example
 * ```tsx
 * const [rootProps] = useBlock(textField, { invalid }, {
 *   style,
 *   styles,
 *   a11y: { hint: invalidHint(invalid, invalidLabel, accessibilityHint) },
 * });
 * ```
 */
export const invalidHint = (
  invalid: boolean,
  label: string,
  hint?: string,
): string | undefined =>
  invalid ? [label, hint].filter(Boolean).join(", ") || undefined : hint;
