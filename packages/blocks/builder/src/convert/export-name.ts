import { tokens } from "@behivetech/blocks.core/tokens";

/** Words a `const` or `export const` cannot be named (`eval` and `arguments` are a SyntaxError as a module binding). */
export const RESERVED = new Set([
  "arguments",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "debugger",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "eval",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "function",
  "if",
  "implements",
  "import",
  "in",
  "instanceof",
  "interface",
  "let",
  "new",
  "null",
  "package",
  "private",
  "protected",
  "public",
  "return",
  "static",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",
]);

/**
 * What the emitted block file declares or imports itself (`defineBlock`, `hook`, `css`, `tokens` and the token
 * groups it destructures from `tokens`): an export or a hook constant of that name would clash with it.
 */
export const takenByBlockFile = (name: string): boolean =>
  ["defineBlock", "hook", "css", "tokens"].includes(name) ||
  Object.hasOwn(tokens, name);

export const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/**
 * The identifier a block is exported under: the root class's last `__` part in camelCase, so `BHT__Tooltip` is
 * `tooltip` and a kebab-case root such as `field-error` is `fieldError` (never `field-error`, which is no
 * identifier). A reserved word, or a name the block file declares itself (`defineBlock`, `css`, a token group), gets `Block` after it. Only the identifier changes: the root class string
 * written in `defineBlock` stays as it is.
 *
 * The name is written as code into the block, the component's import and its `useBlock` call, and the root
 * class can come from a string in the component or from `--root`, so a name that is not a plain identifier
 * is refused, never written.
 *
 * @throws Error when the root class makes no plain identifier.
 */
export const exportNameOf = (rootClass: string): string => {
  const word = rootClass.split("__").at(-1) ?? rootClass;
  const [first = "", ...rest] = word.split(/[-_]+/).filter(Boolean);
  const camel = [
    `${first.charAt(0).toLowerCase()}${first.slice(1)}`,
    ...rest.map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`),
  ].join("");
  let name = /^[0-9]/.test(camel) ? `block${camel}` : camel;

  if (RESERVED.has(name) || takenByBlockFile(name)) {
    name = `${name}Block`;
  }
  if (!IDENTIFIER.test(name)) {
    throw new Error(
      `the root class ${JSON.stringify(rootClass)} makes no plain identifier for the block; pass --root with a plain class name`,
    );
  }

  return name;
};
