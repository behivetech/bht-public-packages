import { a11yOf } from "./a11y-merge.js";
import { webA11y } from "./a11y-web.js";
import { toKebab } from "./names.js";
import { CUSTOM_PROPERTY_NAME } from "./reserved-keys.js";
import { isUnsafeCss } from "./unsafe-css.js";
import { hasOwn, usableOverride } from "./override.js";
import { warnInDevelopment } from "./warn.js";
import type {
  AnyBlock,
  ResolveInput,
  ResolvedBlock,
  VariantProps,
  WebProps,
} from "./types.js";

/** Joins the class names that are not empty, with one space. */
const join = (classes: readonly (string | undefined)[]): string =>
  classes.filter(Boolean).join(" ");

/**
 * The `style` for the run-time custom properties a node was given: only the names its definition declares in
 * `vars`, written as `--property: value`; a name it does not declare is skipped and warns in development, and
 * an undefined value sets nothing. The value is written as given, so the caller CSS-encodes it (`cssUrl` for a
 * URL, a quoted string for text); a value that is not a string, or that `isUnsafeCss` refuses, is skipped and
 * warns in development (it never throws, contract D26). A declared property name that is not a plain identifier
 * (`CUSTOM_PROPERTY_NAME`) sets nothing, which guards a block made without `defineBlock`'s checks.
 */
const varStyle = (
  label: string,
  declared: Readonly<Record<string, string>> | undefined,
  given: Readonly<Record<string, string | undefined>> | undefined,
): Pick<WebProps, "style"> => {
  const entries = Object.entries(given ?? {}).flatMap(([name, value]) => {
    // the property name is written as a style key, so a name that is not a plain identifier (a `;` in it adds
    // declarations to a server-rendered `style` attribute) is refused here, whichever way the block was made
    const known =
      declared !== undefined &&
      hasOwn(declared, name) &&
      typeof declared[name] === "string" &&
      CUSTOM_PROPERTY_NAME.test(declared[name]);

    if (!known) {
      warnInDevelopment(
        () => `${label} declares no var "${name}"; it is skipped`,
      );
    }

    const wrongType = known && value !== undefined && typeof value !== "string";
    const unsafe = known && typeof value === "string" && isUnsafeCss(value);

    if (wrongType) {
      warnInDevelopment(
        () => `${label} var "${name}" is not a string; it is skipped`,
      );
    }
    if (unsafe) {
      warnInDevelopment(
        () =>
          `${label} var "${name}" has a ";", "{", "}" or "\\", a comment mark, a "</", a control character, an unquoted url( or an open quote or bracket; it is skipped (CSS-encode the value, for a URL with cssUrl)`,
      );
    }

    return known && typeof value === "string" && !unsafe
      ? [[`--${declared[name]}`, value] as const]
      : [];
  });

  return entries.length > 0 ? { style: Object.fromEntries(entries) } : {};
};

/**
 * Resolves a block to its class names with no React and no state, for a server template, another
 * framework or an email. It is what `useBlock` calls, so there is one implementation.
 *
 * The root's class string is, in order: the consumer's `className`, `Root--variant` for each
 * variant that is true (in the order the keys were passed, kebab-case), then `Root`. That is the
 * string `getClassName` builds for the same names. A child's class is `Root__child`.
 *
 * The accessibility attributes join the class (contract 7): the root's fixed `a11y`, then that of each variant
 * that is on, in the order the variants are written, then the runtime values of `input.a11y`, as `role` (left
 * out when an HTML element implies it) and `aria-*`. A child's are its own, then its copy under each variant.
 *
 * With `input.styles`, an override block, its classes come last: the override's `Root--variant` for each
 * variant that is on and that the override declares, then its `Root`; and on each child the override
 * declares, its `Root__child`. The override is an ordinary block, so its CSS is the rules the builder wrote
 * for it, and it wins the cascade because the registry's CSS is in a lower layer (`@layer`, see the
 * builder's README), not by coming later in the page.
 *
 * @param block A block made by `defineBlock`.
 * @param variants Flat booleans, one optional key per variant the block declares.
 * @param input The consumer's `className`, the runtime `a11y` values (a label, an id, the current value)
 * and `styles`, an override block (a component's `styles` prop), typed by `StylesFor<typeof block>`.
 * @returns The root's props and `child(name)`, which returns a child's props.
 *
 * It never throws (contract D26). A variant the block does not declare is a type error first; in
 * plain JavaScript it adds no class and warns in development. An unknown child still gets
 * `Root__child`, as `getClassName` does, and warns in development.
 * @example
 * ```ts
 * const { root, child } = resolveBlock(button, { iconOnly: true });
 * root.className; // "BHT__Button--icon-only BHT__Button"
 * child("label").className; // "BHT__Button__label"
 * ```
 */
export const resolveBlock = <B extends AnyBlock>(
  block: B,
  variants: VariantProps<B>,
  input: ResolveInput<B> = {},
): ResolvedBlock<B> => {
  const { name, definition } = block;
  const given: Readonly<Record<string, boolean | undefined>> = variants;

  const modifiers = Object.keys(given).flatMap((variant) => {
    const known = hasOwn(definition.variants, variant);

    if (!known) {
      warnInDevelopment(
        () => `${name} has no variant "${variant}"; it is skipped`,
      );
    }

    return known && given[variant] ? [`${name}--${toKebab(variant)}`] : [];
  });

  const active = new Set(
    Object.keys(given).filter(
      (variant) => hasOwn(definition.variants, variant) && given[variant],
    ),
  );
  const styles = usableOverride(block, input.styles);
  const overrideModifiers = styles
    ? Object.keys(styles.definition.variants ?? {})
        .filter((variant) => active.has(variant))
        .map((variant) => `${styles.name}--${toKebab(variant)}`)
    : [];
  const root: WebProps = {
    className: join([
      input.className,
      ...modifiers,
      name,
      ...overrideModifiers,
      styles?.name,
    ]),
    ...webA11y(a11yOf(definition, active, undefined, input.a11y)),
    ...varStyle(name, definition.vars, input.vars),
  };

  const child = (
    childName: string,
    childInput: ResolveInput = {},
  ): WebProps => {
    if (!hasOwn(definition.children, childName)) {
      warnInDevelopment(() => `${name} has no child "${childName}"`);
    }

    const override =
      styles && hasOwn(styles.definition.children, childName)
        ? `${styles.name}__${toKebab(childName)}`
        : undefined;

    return {
      className: join([
        childInput.className,
        `${name}__${toKebab(childName)}`,
        override,
      ]),
      ...webA11y(a11yOf(definition, active, childName, childInput.a11y)),
      ...varStyle(
        `${name}.children.${childName}`,
        definition.children?.[childName]?.vars,
        childInput.vars,
      ),
    };
  };

  return { root, child: child as ResolvedBlock<B>["child"] };
};
