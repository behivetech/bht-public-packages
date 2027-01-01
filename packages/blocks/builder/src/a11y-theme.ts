import { DEFAULT_THEME, type Theme, type TokenTable } from "./a11y-color.js";
import { BuildError } from "./build-error.js";
import { COLOR_SCHEMES } from "./constants.js";

/*
 * `"blocks": { "theme": { "light": { ... }, "dark": { ... } } }` in a package's `package.json`: the colors the
 * package's app gives the registry's color tokens (a brand), as plain data. The accessibility checks measure the web
 * side of each pair with these values over the registry's, in each scheme, so a pair is held to what the app
 * renders. A key is the custom property name of a color token without its dashes (`md-sys-color-primary`,
 * `color-warning-surface`), the name `tokens.scss` and `hook()` use; a value is a `#rrggbb` color. Native never
 * renders the app's colors, so it keeps measuring the registry's.
 */

const HEX = /^#[0-9a-fA-F]{6}$/;

const fail = (file: string, reason: string) =>
  new BuildError(file, 'package.json "blocks.theme"', reason);

/** Whether the registry has `name` as a color token (a `#hex` or `rgba()` value in both schemes). */
export const isColorToken = (name: string): boolean =>
  [DEFAULT_THEME.light, DEFAULT_THEME.dark].every((table) => {
    const value = Object.hasOwn(table, name) ? table[name] : undefined;

    return typeof value === "string" && /^(#|rgba\()/.test(value);
  });

/** Where a table of colors is read from and what it may name: the error's place, and which keys are tokens it knows. */
export interface ColorSource {
  readonly file: string;
  readonly place: string;
  readonly accepts: (name: string) => boolean;
  readonly acceptsText: string;
  /** Leave a rejected value out of the error: for a file whose content is not the package's own. */
  readonly hideValues?: boolean;
}

/**
 * The colors one scheme declares, validated: each key a token the source accepts, each value a `#rrggbb`.
 *
 * @throws BuildError naming `source.place` when `raw` is not an object, a key is not accepted or a value is not `#rrggbb`.
 */
export const readColors = (
  scheme: string,
  raw: unknown,
  source: ColorSource,
): Record<string, string> => {
  const fail = (reason: string) =>
    new BuildError(source.file, source.place, reason);
  const entries =
    typeof raw === "object" && raw !== null && !Array.isArray(raw)
      ? Object.entries(raw)
      : undefined;

  if (entries === undefined) {
    throw fail(
      `"${scheme}" must be an object of color tokens and #rrggbb colors`,
    );
  }

  return Object.fromEntries(
    entries.map(([name, value]) => {
      if (!source.accepts(name)) {
        throw fail(
          `"${scheme}" names ${JSON.stringify(name)}, which is not ${source.acceptsText}`,
        );
      }
      if (typeof value !== "string" || !HEX.test(value)) {
        throw fail(
          `"${scheme}.${name}" is ${source.hideValues ? "a value" : JSON.stringify(value)}, which is not a #rrggbb color`,
        );
      }

      return [name, value.toLowerCase()];
    }),
  );
};

/**
 * The token values a package is measured with: the registry's, with the colors of its `blocks.theme` over them.
 *
 * @param declared The `blocks.theme` value; `undefined` for none.
 * @param file The block file, named in an error.
 * @returns The registry's own values when nothing is declared.
 * @throws BuildError when `theme` is not an object of `light` and `dark` objects, a key is not a color token of the
 * registry, or a value is not a `#rrggbb` color.
 */
export const readTheme = (declared: unknown, file: string): Theme => {
  let theme: Theme = DEFAULT_THEME;

  if (declared !== undefined) {
    if (
      typeof declared !== "object" ||
      declared === null ||
      Array.isArray(declared)
    ) {
      throw fail(
        file,
        'must be an object: { "light": { ... }, "dark": { ... } }',
      );
    }
    const unknownKey = Object.keys(declared).find(
      (key) => !(COLOR_SCHEMES as readonly string[]).includes(key),
    );

    if (unknownKey !== undefined) {
      throw fail(
        file,
        `unknown key ${JSON.stringify(unknownKey)}: only "light" and "dark" are read`,
      );
    }
    const given = declared as Record<string, unknown>;
    const source: ColorSource = {
      file,
      place: 'package.json "blocks.theme"',
      accepts: isColorToken,
      acceptsText:
        'a color token of the registry (write the custom property name without its dashes, such as "md-sys-color-primary")',
    };
    const light: TokenTable = readColors(
      "light",
      given.light === undefined ? {} : given.light,
      source,
    );
    const dark: TokenTable = readColors(
      "dark",
      given.dark === undefined ? {} : given.dark,
      source,
    );

    // a theme that declares nothing is no theme: the package is measured, and reported, as before
    if (Object.keys(light).length + Object.keys(dark).length > 0) {
      theme = {
        light: { ...DEFAULT_THEME.light, ...light },
        dark: { ...DEFAULT_THEME.dark, ...dark },
        declared: { light, dark },
      };
    }
  }

  return theme;
};
