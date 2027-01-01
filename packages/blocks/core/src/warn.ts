/** React Native's development flag; not declared anywhere else, and absent on the web. */
declare const __DEV__: boolean | undefined;
/** Where there is a `process`, its environment; the read below is the one a bundler replaces. */
declare const process: { env: { NODE_ENV?: string } };

/**
 * Whether the code runs in development: where React Native declares `__DEV__` it decides, and only `true`
 * counts. Everywhere else the read is a bare `process.env.NODE_ENV`, in its own branch, so a bundler that
 * replaces it (Vite, Astro, esbuild `--define`, Next) turns that branch into a constant and strips what it
 * guards in production. Where there is no `process` at all and nothing replaced it, the read throws and
 * the answer is production.
 */
export const isDevelopment = (): boolean => {
  let development = false;

  if (typeof __DEV__ !== "undefined") {
    development = __DEV__ === true;
  } else {
    try {
      // eslint-disable-next-line turbo/no-undeclared-env-vars -- read in the consumer's bundle at run time, not an input of any task of this repo
      development = process.env.NODE_ENV !== "production";
    } catch {
      // no `process` and no replacement: treat as production
    }
  }

  return development;
};

/**
 * Reports a mistake in how a block is used (an unknown variant or child) while developing, and
 * stays silent in production. Rendering never throws for it (contract D26): the class is skipped
 * or still built, and this is the only signal. The message is a function so a production build never
 * builds the string.
 *
 * @param message Builds the text: what went wrong, naming the block and the key.
 */
export const warnInDevelopment = (message: () => string): void => {
  if (isDevelopment()) {
    console.warn(`[@behivetech/blocks.core] ${message()}`);
  }
};

/** Whether a value names an element: a non-blank string, a list with something in it, or a count above zero. */
const names = (value: unknown): boolean => {
  let named = Boolean(value);

  if (typeof value === "string") {
    named = value.trim() !== "";
  } else if (Array.isArray(value)) {
    named = value.length > 0;
  }

  return named;
};

/**
 * The run-time check of `named: true` (contract 7.2), which neither the types nor the builder can make: the
 * element is named where it is rendered, so only the renderer can see whether a name reached it. A renderer
 * whose name comes from its consumer calls this once the element is rendered (from an effect), and development
 * says so when none did. A name given by the library that renders the element (Radix names a tab panel by its
 * tab) needs no check.
 *
 * @param blockName The block's name, for the message (`select.name`).
 * @param candidates Every value that could name the element: on native the `accessibilityLabel`, `aria-label`,
 * `accessibilityLabelledBy` and `aria-labelledby` it is given; on the web its `aria-label` and `aria-labelledby`
 * attributes and the number of its `<label>`s.
 */
export const warnUnnamed = (
  blockName: string,
  candidates: readonly unknown[],
): void => {
  if (!candidates.some(names)) {
    warnInDevelopment(
      () =>
        `${blockName} has a role that needs an accessible name, and none reached it: give it an accessibilityLabel on native, or an aria-label, an aria-labelledby or a <label> on the web (a FormField's label names it there)`,
    );
  }
};
