// Which module of a block a renderer may import (contract 940). A block has three generated modules beside its
// definition, and a renderer imports the one for its platform, by full name:
//
//   button.tsx          import { button } from "./button.block.web"      (names and accessibility, no styles)
//   button.native.tsx   import { button } from "./button.block.native"  (the StyleSheets and the plan)
//   button.block.ts     the definition: read by the builder, `block check` and tests, never by a renderer
//
// A renderer that imports the definition puts every style value and token reference into a browser bundle, which
// `<name>.block.css` already holds; a web renderer that imports the native module would put `react-native` in
// one; a native renderer that imports the web module would have no styles.

import { importsOf } from "./packaging-imports.ts";
import { GENERATED, SOURCE, type FileProblem } from "./syntax.ts";

/** An import of a block's definition: `./button.block`, with or without `.js`/`.ts`, by any path. */
const DEFINITION = /(?:^|\/)[^/]+\.block(?:\.[jt]s)?$/;
const NATIVE_MODULE = /(?:^|\/)[^/]+\.block\.native(?:\.[jt]s)?$/;
const WEB_MODULE = /(?:^|\/)[^/]+\.block\.web(?:\.[jt]s)?$/;
// Only tests are exempt (contract 940, section 5): an example file ships to the browser and renders in the docs
// site's frames, so it is held to the rule like a component.
const TEST_FILE =
  /(?:\.(?:spec|test|test-d)\.[mc]?tsx?|\.d\.ts|(?:^|\/)__tests__\/.*)$/;
const NATIVE_FILE = /\.native\.[jt]sx?$/;
// A file of a native-only app is a `.tsx`, not a `.native.tsx`; what makes it native is the runtime it imports.
const NATIVE_RUNTIME = /from\s+["']@behivetech\/blocks\.core\/native["']/;

/**
 * The problems of the files of a folder that load a block module they must not: the definition by a file that
 * is not a block file, a generated module or a test (`definition-in-renderer`), and the module of the other
 * platform (`wrong-platform-module`). `import type` loads nothing and is allowed; a static import, an
 * `export ... from`, `import x = require("…")`, `import("…")` and `require("…")` all count.
 *
 * @param files The folder's own files, name to text.
 * @param nativeOnly Whether the package renders only on a device: all its renderers are native.
 */
export const checkGeneratedImports = (
  files: Readonly<Record<string, string>>,
  nativeOnly = false,
): FileProblem[] =>
  Object.entries(files).flatMap(([name, text]) => {
    const read =
      SOURCE.test(name) &&
      !/\.block\.ts$/.test(name) &&
      !GENERATED.test(name) &&
      !TEST_FILE.test(name) &&
      /\.block\b/.test(text);
    const native =
      nativeOnly || NATIVE_FILE.test(name) || NATIVE_RUNTIME.test(text);
    const wanted = native ? "native" : "web";

    return read
      ? importsOf(name, text).flatMap(({ specifier, line }): FileProblem[] => {
          let problem: FileProblem | undefined;

          if (DEFINITION.test(specifier)) {
            problem = {
              file: name,
              line,
              rule: "definition-in-renderer",
              message: `imports the definition "${specifier}", which puts every style value and token of the block into the bundle that loads this file; import "${specifier.replace(/(\.[jt]s)?$/, `.${wanted}`)}", the module the builder writes for ${native ? "native" : "the web"} (\`pnpm block:build\`), and import the definition as a type only when you need its type`,
            };
          } else if (!native && NATIVE_MODULE.test(specifier)) {
            problem = {
              file: name,
              line,
              rule: "wrong-platform-module",
              message: `a web file imports the native module "${specifier}", which loads react-native into a web bundle; import "${specifier.replace(/\.native(\.[jt]s)?$/, ".web")}"`,
            };
          } else if (native && WEB_MODULE.test(specifier)) {
            problem = {
              file: name,
              line,
              rule: "wrong-platform-module",
              message: `a native file imports the web module "${specifier}", which holds no styles; import "${specifier.replace(/\.web(\.[jt]s)?$/, ".native")}"`,
            };
          }

          return problem ? [problem] : [];
        })
      : [];
  });
