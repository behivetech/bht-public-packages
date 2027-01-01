// A block's generated stylesheet (`<name>.block.css`, written by `block build`), imported for its side effect:
// the library's bundler turns it into the package's stylesheet. Reference this file so the import type-checks:
// `/// <reference types="@behivetech/blocks.builder/css" />` in a `.d.ts` of the package, or
// `"types": ["@behivetech/blocks.builder/css"]` in its tsconfig.
declare module "*.css";
