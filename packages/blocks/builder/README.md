# @behivetech/blocks.builder

The `block` command for `@behivetech/blocks.core`: it turns each `<name>.block.ts` definition into the CSS the web ships and the StyleSheet module React Native reads, runs the accessibility checks on it, and converts a BEM stylesheet into a block.

A block is a component's styles written once, as typed data, with `defineBlock` from `@behivetech/blocks.core`. This package is its build step. It is a command, not a bundler plugin: it writes ordinary files beside the source, so every bundler works unchanged, and you commit what it writes, so whoever installs your package needs no build step.

| Command                                                                          | What it does                                                                                                                                        |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `block build [--strict] [folder...]`                                             | writes `<name>.block.css`, `<name>.block.web.ts` and `<name>.block.native.ts` beside every `<name>.block.ts`, and runs the accessibility checks     |
| `block watch [folder...]`                                                        | builds, then rewrites a block's files whenever its `<name>.block.ts` changes                                                                        |
| `block check [--strict] [folder...]`                                             | fails when a generated file is not what `build` would write, or has no `<name>.block.ts` beside it                                                  |
| `block new <name> [folder] [--prefix <Prefix>] [--client]`                       | writes a new block component from the shipped templates ([below](#starting-a-component-block-new))                                                  |
| `block lint [folder...]`                                                         | checks the conventions a block and its component follow, and prints each finding with its file, line and rule ([below](#linting-blocks-block-lint)) |
| `block convert [--dry-run] [--root <ClassName>] <name>.module.scss [<name>.tsx]` | writes `<name>.block.ts` from a BEM stylesheet and rewrites its component to `useBlock` ([below](#converting-a-component-block-convert))            |

## Install

```bash
pnpm add @behivetech/blocks.core
pnpm add -D @behivetech/blocks.builder
```

`@behivetech/blocks.core` is what your components import at run time (`defineBlock`, `useBlock`, the `tokens`); the builder is a development dependency. The builder depends on the exact version of `@behivetech/blocks.core` it was built against, and a release of blocks.core releases the builder with it: when you update one, update the other. It is built and tested on Node 26, and its `engines.node` is `26.x`: any other major, older or newer, gets an engine warning, or a failure under `engine-strict`.

## Quick start

Write the block, `src/status-chip.block.ts`, in an ES module package (`"type": "module"`):

```ts
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color, spacing, shape } = tokens;

export const statusChip = defineBlock("StatusChip", {
  display: "inline-flex",
  alignItems: "center",
  padding: [spacing[1], spacing[3]],
  borderRadius: shape.cornerFull,
  backgroundColor: color.surfaceContainerHigh,
  color: color.onSurface,

  children: {
    label: { fontWeight: "600" },
  },

  variants: {
    active: {
      backgroundColor: color.primaryContainer,
      color: color.onPrimaryContainer,
    },
  },
});
```

Give the commands a script each (scripts of your own: the commands run through the `block` bin, so `pnpm exec block build src` and `npx block build src` work too). The header of each generated file tells a person how to rebuild it with the command of your package manager, read from the repo's files, not the machine's tools (walking up from the block, the nearest folder with a `packageManager` field, which wins, or a lockfile, searched no higher than the folder that holds `.git`: `pnpm block:build`, `npm run block:build`, `yarn block:build` or `bun run block:build`; with neither, or with the lockfiles of two managers in one folder, "run the `block:build` script"), so the script keeps that name:

```json
{
  "scripts": {
    "block:build": "block build src",
    "block:check": "block check src"
  }
}
```

`pnpm block:build` writes `status-chip.block.css`, `status-chip.block.web.ts` and `status-chip.block.native.ts` beside the block. The CSS (the header names `pnpm block:build` in a pnpm repository):

```css
/* GENERATED from status-chip.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`. */

.StatusChip {
  display: inline-flex;
  align-items: center;
  padding: var(--spacing-1, 0.25rem) var(--spacing-3, 0.75rem);
  border-radius: var(--md-sys-shape-corner-full, 9999px);
  background-color: var(--md-sys-color-surface-container-high, #e8e8e8);
  color: var(--md-sys-color-on-surface, #1b1b1b);
}

.StatusChip__label {
  font-weight: 600;
}

.StatusChip--active.StatusChip {
  background-color: var(--md-sys-color-primary-container, #e8ddff);
  color: var(--md-sys-color-on-primary-container, #4c3e76);
}
```

The component imports the CSS and spreads what `useBlock` returns:

```tsx
import { useBlock } from "@behivetech/blocks.core";
import type { ReactNode } from "react";
import { statusChip } from "./status-chip.block.web";
import "./status-chip.block.css";

interface StatusChipProps {
  active?: boolean;
  children?: ReactNode;
}

export function StatusChip({ active = false, children }: StatusChipProps) {
  const [rootProps, childProps] = useBlock(statusChip, { active });

  return (
    <span {...rootProps}>
      <span {...childProps("label")}>{children}</span>
    </span>
  );
}
```

A React Native renderer (`status-chip.native.tsx`) makes the same call with `useBlock` from `@behivetech/blocks.core/native` and imports `./status-chip.block.native`. A renderer imports the module the builder wrote for its platform by its full name and never the block itself (`status-chip.block.ts`): `block lint` fails one that does (`definition-in-renderer`), because the browser bundle would then carry every style value and token the CSS already holds. Run `block check` (the `block:check` script) in CI and in front of the package's build, so a generated file that was not rebuilt fails there. The README of `@behivetech/blocks.core` covers the definition (states, positions, breakpoints, the `web` and `native` hatches, accessibility) and `useBlock`.

## Set up your project

Besides the block files, a new library needs these. Each was run in a new library that installed the packed `@behivetech/blocks.core` and `@behivetech/blocks.builder`.

- **Type the `*.css` import** a web renderer makes: reference the builder's declaration in a `.d.ts` file of the package, `/// <reference types="@behivetech/blocks.builder/css" />` ([below](#the-css-typing-css)).
- **Set the layer order.** Name a layer in the package's `package.json` (`"blocks": { "layer": "acme" }`) and have the app that installs it declare `@layer base, acme;` before any of the CSS loads, so the app's own stylesheet and a `styles` override win over the library ([Cascade layer](#what-it-writes-and-what-it-refuses)).
- **Type-check and test a native renderer, and set up Metro.** A `tsconfig.native.json` with `customConditions: ["react-native"]`, a Jest config for `jest-expo` that resolves one copy of `react`, `react-native` and `react-native-safe-area-context`, and a Metro snippet that resolves the same three from the app: all in [Set up your project](https://www.npmjs.com/package/@behivetech/blocks.core#set-up-your-project) in the README of `@behivetech/blocks.core`.
- **Keep `react` and `react-native` out of `dependencies`** (list them as peers and dev dependencies): `block lint` reads a package with `react-native` or `expo` in `dependencies` and neither `react-dom` nor `next` as a dependency or a peer dependency as native-only.

The guides on the BEhive Tech docs site take you through a first block ([Blocks](https://platform.behivetech.com/docs/guide/blocks)), [Writing blocks](https://platform.behivetech.com/docs/guide/writing-blocks), [Block accessibility](https://platform.behivetech.com/docs/guide/block-accessibility), [Blocks on native](https://platform.behivetech.com/docs/guide/blocks-on-native), [Overriding block styles](https://platform.behivetech.com/docs/guide/overriding-block-styles) and [Converting to blocks](https://platform.behivetech.com/docs/guide/converting-to-blocks). They are written as the BEhive Tech repository runs the commands (`pnpm block:build`, `pnpm check:blocks`); the "Outside this repository" table in the first guide maps each to the `block` command you run.

## With `@behivetech/blocks.core` and the tokens

- **`@behivetech/blocks.core`** is the runtime: `defineBlock`, `useBlock` and `resolveBlock`, the typed `tokens`, and (at `@behivetech/blocks.core/native`) the function the generated native module calls. It never needs the builder at run time. The builder reads the tables of keys and the checks it shares with `defineBlock` from `@behivetech/blocks.core/build`, a subpath no renderer imports.
- **`@behivetech/blocks.builder`** is the build step: it runs each definition, validates every value, checks the accessibility and writes the three files. A block that was never built has class names with no CSS on the web and no styles on native (`useBlock` warns there in development).
- **The tokens.** The CSS reads each token as a custom property with its light value as the fallback (`var(--md-sys-color-primary, #64558f)`), so it renders with no other stylesheet, in the light scheme. Load the token sheet of `@behivetech/tokens` once in the app (`@use "@behivetech/tokens/tokens.scss";`) and the same CSS follows the dark scheme and any theme the app sets. React Native has no custom properties: the builder writes each token's light and dark value into the StyleSheets, from the token table it ships with (the default theme of `@behivetech/tokens`).

## Commands

`block build`, `block watch` and `block check` take the folders to search (the current one when none is given) and find every `<name>.block.ts` under them, skipping `node_modules`, `dist`, `coverage`, `__fixtures__`, `fixtures`, `__mocks__`, `__tests__` and any folder whose name starts with a dot (a block kept in one is not built). `block convert` looks for what still names a stylesheet in every source folder, test and fixture folders included, and skips only `node_modules`, `dist`, `coverage` and dot folders. The accessibility options (`blocks.a11y`) read a package's folders for its block names once per process and keep them; `block watch` clears them before each rebuild. A long-running caller of the builder's `buildBlockFile` that adds, renames or deletes blocks between builds sees a new block at once (a declaration naming one it has not seen triggers a fresh read) but a deleted one only in a new process. `build` and `check` exit with 1 when a file fails; a command the builder does not know prints the usage and exits with 2.

- **`block build`** writes the three files, then lists the escape hatches in use and the accessibility findings that do not fail the build. An accessibility error fails it; `--strict` fails it on a warning too.
- **`block watch`** builds, then rebuilds a file whenever it changes. A failure is printed and the watch goes on. It takes no `--strict`.
- **`block check`** writes nothing: it fails when a `<name>.block.css`, `<name>.block.web.ts` or `<name>.block.native.ts` differs from what `build` would write now (a missing one counts), when one has no `<name>.block.ts` beside it, on an accessibility error, with `--strict` on a warning, and for a package whose `exports["."]` hides its native build (see [The `exports` check](#the-exports-check)).
- **`block new`** is described under [Starting a component: `block new`](#starting-a-component-block-new).
- **`block lint`** is described under [Linting blocks](#linting-blocks-block-lint).
- **`block convert`** is described under [Converting a component](#converting-a-component-block-convert).

`block build` also prints a report of every escape hatch in use: each `web` declaration, each selector it writes, each `@keyframes`, `@page`, `@container` and `@media` of `web`, each `pseudo`, state and `inside` entry native ignores, each `print` entry and the `web` of each `media` entry, each `native` key, and each text property of the root's states, `nth` or `media` that children do not inherit on native, one line each as `<file>: <path>: <what and what it means>`, so what a platform lacks is visible.

A package that never ships React Native (a Next app's local components) says so in its `package.json`, `"blocks": { "native": false }`: build, watch and check then write and compare the CSS and the web module only, so no `<name>.block.native.ts` (which imports `react-native`) lands in an app that does not have it, and a leftover one fails `block check`.

A file is rewritten only when its text changes, and a block that cannot be written on native (or on the web) writes neither file. The output goes through Prettier with the configuration Prettier finds for that file in your project, so it equals what a format-on-commit hook leaves and `block check` can compare bytes. Commit the generated files: a consumer needs no build step.

A block file exports one or more blocks (the result of `defineBlock`) and must sit in an ES module package (`"type": "module"`). Several blocks in one file are written in the order of their export names.

The rest of this page is the reference.

## In a package

This is how the BEhive Tech component packages are set up; the fields are the same for any package, whatever bundles it (tsup, esbuild, Vite in library mode).

The renderer imports the CSS the builder wrote. The package's build runs `block check` first, so a stale or missing committed file fails the build instead of being rewritten (you run `block build` while you work). Do not run `block build` in the package's `build`: it would rewrite a stale committed file and the check could never fail. A package with a `<name>.native.tsx` renderer builds a native bundle with the [native preset](#the-native-build-preset-native-preset) below, and declares it:

```json
{ "scripts": { "build": "block check && tsup" } }
```

```tsx
import "./button.block.css";
```

```json
{
  "exports": {
    ".": {
      "react-native": {
        "types": "./dist/native/index.d.ts",
        "default": "./dist/index.native.js"
      },
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    },
    "./styles.css": "./dist/index.css"
  },
  "react-native": "./dist/index.native.js",
  "files": [
    "dist",
    "index.ts",
    "button.tsx",
    "button.native.tsx",
    "button.block.ts",
    "button.block.css",
    "button.block.web.ts",
    "button.block.native.ts"
  ],
  "peerDependencies": { "react": "^19.2.7", "react-native": "*" },
  "peerDependenciesMeta": {
    "react": { "optional": true },
    "react-native": { "optional": true }
  }
}
```

The native pass is a third pass after the two web ones; it builds `dist/index.native.js` from the same `index.ts` with `.native.tsx` and `.native.ts` ahead of `.tsx` and `.ts`, so `./button` is `button.native.tsx`. A block module is not found this way: a native renderer imports `./button.block.native`, and a web renderer `./button.block.web`, by their full names. `react`, `react-native` and the package's dependencies stay external, and the pass writes no stylesheet. The web passes never resolve a `.native` file, so `react-native` is imported by `index.native.js` only. `react-native` is an optional peer: a web install does not install it. The type check of a `.native.tsx` file needs `react-native`'s types in that package: install it as a development dependency and give the native files a `tsconfig.native.json` ([Set up your project](https://www.npmjs.com/package/@behivetech/blocks.core#set-up-your-project)).

The same pass writes `dist/native/` (`emitNativeDeclarations`, from `@behivetech/blocks.builder/native-preset`): the declarations of the native entry, one `.d.ts` per source file it reaches, so an app that sets `customConditions: ["react-native"]` (Expo's `tsconfig.base` does) type-checks `onPress` and `accessibilityLabel`, and any other consumer reads the web `types` as before. `react-native` sits ahead of `types` in `exports["."]` because TypeScript takes the first condition it matches, and the nested `types` is skipped by Metro, which matches `react-native` and reads `default`. A native file that takes a type from its web twin (`import type { ButtonSize } from "./button"`) re-exports it (`export type { ButtonSize } from "./button"`), so the native entry declares the same names as the web one.

The BEhive Tech registry's tsup preset emits a plain `.css` import to `dist/index.css`, the `./styles.css` export, and runs the native pass from the builder's `./native-preset`. Your build uses the same pieces: see [The native build preset](#the-native-build-preset-native-preset) and [The `*.css` typing](#the-css-typing-css).

### The native build preset: `./native-preset`

`@behivetech/blocks.builder/native-preset` is the native bundle pass, for a block library that builds with tsup or with esbuild itself (`tsup` and `esbuild` are optional peer dependencies of the builder: install the one you use). It builds `dist/index.native.js` with `.native.tsx` and `.native.ts` ahead of `.tsx` and `.ts`, resolves a relative `./x.js` specifier to `x.native.tsx` when that file exists (esbuild would otherwise bundle the web component), leaves `react-native` external, writes no stylesheet, and writes `dist/native/*.d.ts` (`emitNativeDeclarations`), the declarations `exports["."]["react-native"].types` names.

```ts
// tsup.config.ts: the web build is yours; the native pass is a config of its own
import { defineConfig } from "tsup";
import { nativePassConfig } from "@behivetech/blocks.builder/native-preset";

export default defineConfig(
  nativePassConfig(
    { target: "es2022" },
    {
      entry: ["index.ts"],
      external: ["react"],
      plugins: [],
      esbuildPlugins: [],
    },
    true,
  ),
);
```

```ts
// esbuild itself
import { build } from "esbuild";
import {
  emitNativeDeclarations,
  nativeEsbuildOptions,
} from "@behivetech/blocks.builder/native-preset";

await build({
  ...nativeEsbuildOptions(),
  entryPoints: ["src/index.ts"],
  outfile: "dist/index.native.js",
  bundle: true,
  format: "esm",
  external: ["react", "react-native"],
});
// an object names each declaration by its output name: `dist/native/index.d.ts` for a `src/` entry too
emitNativeDeclarations(process.cwd(), { index: "src/index.ts" });
```

`nativePassConfig` is typed with tsup's `Options`, so the declarations of the subpath import tsup's types: an esbuild-only project that does not install tsup sets `skipLibCheck`. The declarations are the native program's: the package's `tsconfig.json` (or `tsconfig.native.json`, which wins) is read with `.native` files ahead of their web twins, and a type error in it fails the pass. `nativePassConfig(own, base, native)` takes the package's own tsup options (`define`, `target`, `noExternal`, `esbuildOptions`, ...), what the web passes start from, and `true` or the entry names to build (`["index", "rich-text"]` leaves a server-side entry out). The chaining of the passes (web first, native last) stays the caller's: the BEhive Tech registry's `createComponentConfig` runs the pass as a second `tsup` process after the esm one.

### The `exports` check

`block check` fails a package that has a block file and any native renderer (a `.native.tsx`, or a `.native.ts` that is not a generated `<name>.block.native.ts`) when its `exports["."]` does not list `react-native` first, holding exactly `types` then `default`. The package is the nearest `package.json` above the block that has a `name` (a nameless nested one does not hide it), and its own `"blocks": { "native": false }` does not exempt it: TypeScript and Metro take the first condition they match, so a `react-native` condition behind `types` is never reached. The message names the shape to write (`{ "types": "./dist/native/index.d.ts", "default": "./dist/index.native.js" }`, as in the example above). A private package with no `exports` (an app) is left out.

### The `*.css` typing: `./css`

A block's renderer imports `<name>.block.css` for its side effect, which TypeScript types only with a module declaration. `@behivetech/blocks.builder/css` is that declaration (`declare module "*.css"`), shipped as `block-css.d.ts`: reference it from a `.d.ts` of the package (`/// <reference types="@behivetech/blocks.builder/css" />`) or list it in the tsconfig's `types`. Without it `tsc` fails with `TS2882: Cannot find module or type declarations for side-effect import of './status-chip.block.css'`.

## What it writes and what it refuses

For `button.block.ts` it writes `button.block.web.ts` (below), `button.block.native.ts` (below) and `button.block.css`, with today's class names and selectors (`.Root--mod.Root` for the root under a modifier, `.Root--mod .Root__child` for a child), so converting a component changes no winner in the cascade. The tests check the CSS of a reference Button and a parity fixture byte for byte, and compare the native module by value (the merged sheets and the plan).

The rules are in order: the root, each child in the order written, each variant in the order written (its own rules, then the rules of the children it changes), then `@page` and `@keyframes` last. Within a node: its declarations (the universal properties, then the `web` declarations), `nth` (each entry followed by the children it restyles), `states` (in the fixed order `hover`, `focus`, `focusVisible`, `focusWithin`, `focusVisibleWithin`, `pressed`, `disabled`, `empty`, `invalid`, `delayedOpen`, `open`, each followed by the children it restyles and its nested states), `pseudo` (`before`, `after`, `placeholder`, `selection`, `backdrop`, `detailsMarker`, then the pseudo-elements of the children an `nth` entry restyles, then the pseudo-elements of the states), the `web` selector blocks, the `inside` rules, `media` (each entry's own rules, then its `nth`, `states` and `pseudo`; the `@media` and `@container` blocks of `web` write theirs the same way). The one exception is a plain `"&:focus"` selector key still in a file on the `reachingSelectors` list, on a node whose `focusVisible` state writes a rule of its own: it is written just before that `focusVisible` rule, so `:focus-visible` wins over it.

The named keys build to the selector of the selector key they replace, and `unless` to one `:not()` so the specificity is the same:

| Key                                               | Builds                                                                                                   | Example                                                                    |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `pseudo.after` (and the other pseudo-elements)    | `.Root::after`                                                                                           | `pseudo: { after: { opacity: 0.5, web: { content: '""' } } }`              |
| `states.focus` (and the other states)             | `.Root:focus`                                                                                            | `states: { focus: { outlineWidth: 2 } }`                                   |
| `states.hover.web`                                | declarations of `.Root:hover` only the web has                                                           | `states: { hover: { web: { cursor: "pointer" } } }`                        |
| `states.hover.unless`                             | `.Root:hover:not(:disabled, .Root--loading)`                                                             | `hover: { unless: { states: ["disabled"], variants: ["loading"] } }`       |
| `states.focusVisible.states.pressed`              | `.Root:focus-visible:active`                                                                             | `focusVisible: { states: { pressed: { opacity: 0.8 } } }`                  |
| `states.hover.pseudo.after`                       | `.Root:hover::after`                                                                                     | `hover: { pseudo: { after: { opacity: 1 } } }`                             |
| `states.open` (a `<details>` the browser opened)  | `.Root[open]`; a child's state with `children` is `.Root__more[open] .Root__label`                       | `more: { states: { open: { children: { label: { display: "none" } } } } }` |
| `media.print.pseudo.before` (and `states`, `nth`) | `@media print { .Root::before }`                                                                         | `media: { print: { pseudo: { before: { web: { display: "none" } } } } }`   |
| `"@media (...)": { pseudo }` (and `@container`)   | `@media (...) { .Root::after }`                                                                          | `web: { "@media (hover: hover)": { pseudo: { after: { opacity: 0 } } } }`  |
| `nth.last.children.cell`                          | `.Root__row:last-child .Root__cell` (the cells of the last row; skipped on native, listed in the report) | `row: { nth: { last: { children: { cell: { borderBottomWidth: 0 } } } } }` |
| `nth["3n+2"]`, `nth.lastOfMany`                   | `.Root:nth-child(3n + 2)`, `.Root:last-child:not(:only-child)`                                           | `nth: { "3n+2": { opacity: 0.5 } }`                                        |
| `inside: [{ block, variant }]`                    | `.Other--variant .Root`                                                                                  | `inside: [{ block: sheet, variant: "print", opacity: 1 }]`                 |

**Cascade layer.** A package names the layer its blocks are written in, in its own `package.json`: `"blocks": { "layer": "acme" }` (identifiers joined by dots) writes every block of the package, keyframes included, inside `@layer acme { ... }`, and `"layer": false` writes none; anything else fails the build. A library puts its blocks in a layer and its consumers' blocks stay outside one: CSS in no layer beats every layer, so an override block (the `styles` prop) or a consumer's stylesheet wins over the library on the web whatever the specificity of their selectors, as they do on native. The app that installs the library declares the order once, before any of that CSS loads, with its own element rules (a reset, `p { margin }`) in a layer below: `@layer base, acme;`. A package with no `layer` setting gets the layer the workspace root gives its folder, for a monorepo whose component packages share one: the root (the nearest folder with `pnpm-workspace.yaml`, or with a `package.json` that declares npm or yarn `workspaces`) names the folders in its `package.json`, `"blocks": { "layers": { "bht": ["packages/atoms/*", "!packages/atoms/plain"] } }` (`*` is one folder, a `!` glob leaves one out), and a root `layers` that is not layer names to lists of globs fails the build. The BEhive Tech registry puts every component package in `bht`. Blocks anywhere else (an app's, where the overrides live) are unlayered. The native module is not affected.

Values are validated, because strings such as `"0.875rem 1.125rem"` are invisible to TypeScript. A failure names the file and the key and fails the build:

```
button.block.ts: BHT__Button.variants.primary.padding: "16px" is a px length: padding takes rem (px is for borders, outlines, shadows and radii)
```

It refuses a px length outside borders, outlines and radii, a negative padding, a unit or keyword the universal subset does not have (`em`, `vh`, `calc()`, `currentColor`), a transform step that is not one function with a finite number or `<n>deg`, a universal value that is not safe CSS (see below), a web-only property written at the top level (write it in `web`), an unknown property, token or key, a variant that changes a child the block does not declare, and a state, `nth` or `media` key that the format does not have. In `web`, property names (a camelCase one, a `--custom` one, or a vendor-prefixed one such as `WebkitLineClamp` or `-webkit-line-clamp`) and keyframes names must be plain identifiers, and every string value, `css` value and `&` selector key, like every universal value, must pass `isUnsafeCss` from `@behivetech/blocks.core/build`: a `;` (except inside a quoted `url(` string), `{`, `}` or `\`, a comment mark, a `</`, a control character (a line break only between the tokens of a `css` value), an unquoted `url(`, or a quote, parenthesis or bracket left open is refused wherever it stands, inside a quoted string too. An `&` key must also contain `&` in each of its comma-separated selectors (`"&, body"` is refused). A selector that does not start with `&` (`:root &`, `body:has(&)`, `:root:has(&)`) is refused: a block never sets anything on the document root, so the print page is set by the component that owns the printed content, through a variant's own `print` media entry. A `media` entry is written in an `@media` block (`(min-width: 48rem)` for `md`, `(prefers-reduced-motion: reduce)` for `reducedMotion`), smallest breakpoint first whatever order it was written in. The `reducedMotion` entry may also hold `web` declarations, written in its `@media` block after its style properties; a selector block or an at-rule there is an error. The build still reads a selector key, but `block lint` refuses one outside the `reachingSelectors` list (see Linting blocks); write the named keys above instead. An `inside` entry names an `AnyBlock` by its imported definition and one of its variants: another block's variant that does not exist, or a `block` that is not a block definition, fails the build naming the entry.

Tokens are written as `var(--name, <light value>)`; the light values come from the token table this package ships with, generated from the token sheet of `@behivetech/tokens`.

## The web module

For `button.block.ts` the builder writes `button.block.web.ts`, which a web renderer imports by its full name. It calls `createWebBlock(name, { structure })` from `@behivetech/blocks.core` and exports each block under the name the source exports it, typed as the source block (`import type`, erased by every bundler), so `StylesFor<typeof button>` and `useBlock(button, …)` type-check as they do with the source. The structure holds the names of the children and variants, the fixed `a11y` of each node (root, child, variant, and a variant's copy of a child when it carries one; a variant with nothing is `sm: {}`) and the `vars` maps, and nothing else: no style value, token, `states`, `nth`, `media`, `web` or `native`. It is written from the compiled parts, not copied from the definition, so a key a block can carry later does not reach a browser bundle by being copied, and every name is written as an escaped string literal. The web `resolveBlock` reads it like a definition: the class names, `role` and `aria-*` attributes and run-time custom properties come out the same, which `web-parity.test.ts` proves for every committed block. The web CSS stays in `<name>.block.css`. A package that sets `"blocks": { "native": false }` gets this module and the CSS, no native module.

## The native module

For `button.block.ts` the builder writes `button.block.native.ts`, which a native renderer imports by its full name, and which calls `createNativeBlock(name, { structure, sheets, plan, tokens })` from `@behivetech/blocks.core/native`:

- **Entries.** One `StyleSheet.create` entry for the root (`root`), each child (`__label`), each variant's root (`--primary`), each child under a variant (`--iconOnly__label`), and each `nth` and state rule (`root:pressed`, `__action:notFirst`), only when it has declarations. An entry that reads a color token is written once per scheme from the native token object (`src/native-tokens.ts`, generated with `tokens.scss`); every other entry is one object shared by `light` and `dark`.
- **Units and shorthands** are converted like this: rem times 16 dp, every box shorthand (`padding`, `margin`, `inset`, `borderWidth`, `borderColor`, `borderRadius`, `border`, `gap`) as its four sides or corners in every entry, the `native` hatch's too, because React Native ranks a longhand above its shorthand whatever their order and mixed forms would break overrides, `inline-flex` as `flex` with the CSS default `flexDirection: "row"` written out when neither the entry nor the node's base entry sets a direction, and an `em` letter spacing as em times the entry's font size (else the node's base entry's; neither is a build error).
- **Tokens.** Beside the sheets the module records the token every color property of an entry read, by entry key (`tokens: { root: { borderTopColor: "md-sys-color-outline-variant" } }`), under the name a brand table keys it by: a `hook("brand-red-vivid", fallback)` accent lists its own name and then the fallback's, and any other hook is its fallback token. A color written as a literal records nothing. The runtime recolors a brand by these names, so two tokens that share a registry color stay two roles; the entries keep the registry's colors, so nothing changes without a brand.
- **The plan** lists, per node, the entries in the order the web cascade applies them: by the specificity of the selector the web builder writes for the entry, then by the order it writes them.
- **Text twins.** The root's text properties are copied into `root~text` and `--variant~text` entries that the front of every child's plan applies, because text properties reach only a nested `Text` on native.
- **The `native` hatch** is read: a universal property overrides the node's own (a length in dp), `elevation`, `shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius`, `includeFontPadding` and `textAlignVertical` are added, `hitSlop` (root only: a child or a variant is refused) goes to the structure and comes back on the root's props, and `native.states` to the state entries.
- **Refused**, naming the file and the key: whatever the web builder refuses, a native-hatch property that does not exist, two border sides with different styles in one entry, an `em` letter spacing with no font size, and a state or `nth` key that the format does not have.

`block check` compares the generated files with what the builder would write and fails on a missing or stale one, and on a `.block.css`, `.block.web.ts` or `.block.native.ts` with no `.block.ts` beside it.

## Accessibility checks

`block build` runs the accessibility checks on every block, for each color scheme, on the base and on each variant alone over the base, reading the tokens and never the CSS. **An error fails the build**, naming the file, the node and both sides of the comparison; warnings and info are listed after the build, and `block build --strict` fails on warnings too.

| Check                                             | Level   | What it needs                                                                                                                                                                                                                                                                    |
| ------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `a11y/contrast-text`                              | error   | text color on its background, 4.5:1 (3:1 for large text)                                                                                                                                                                                                                         |
| `a11y/contrast-unknown`                           | warning | the pair cannot be measured: a `web` color that is not a token, a hook or a `#hex`, alpha with no surface to measure it over, a color inherited all the way up, or no background on the node or the root and no `surface` declared (see below)                                   |
| `a11y/contrast-focus`                             | error   | a focus ring at 3:1: against the node's background when drawn inside it (a negative `outlineOffset`), else against the `surface` token                                                                                                                                           |
| `a11y/focus-visible`                              | error   | an interactive role has `states.focusVisible` with an `outlineWidth` of 2 px or more and an outline style that draws (on the node, on a `pseudo` of the state such as a card's `::after` cover, or such an outline on `:focus-visible` in `web`), and a visible change on native |
| `a11y/target-size-native`, `a11y/target-size-web` | error   | 44 dp (the larger of `minHeight` and `height`, plus twice the `hitSlop`) on native, 24 px on the web (a hit area written as `pseudo.before` counts, and so does a `&::before` block of `web` in a file on the `reachingSelectors` list)                                          |
| `a11y/target-size-unknown`                        | warning | an interactive node with no size to read                                                                                                                                                                                                                                         |
| `a11y/hidden-interactive`                         | error   | a node with `hidden: true` that has an interactive role or a `pressed` state                                                                                                                                                                                                     |
| `a11y/variant-state`                              | error   | a variant named `disabled`, `busy` or `loading`, `selected`, ... sets the matching `a11y` key                                                                                                                                                                                    |
| `a11y/variant-state-name`, `a11y/role-missing`    | warning | a variant that sets a state under another name; a node with `states` and no role of its own or on the root (not asked of a web-only package)                                                                                                                                     |
| `a11y/native-unsupported`                         | info    | an `a11y` key, or the role `textbox`, that native has no prop for                                                                                                                                                                                                                |

A web-only package (`"blocks": { "native": false }` in its `package.json`) is held to the web's rules only: the native focus-change rule, `a11y/target-size-native` and `a11y/native-unsupported` are not run for it, and `a11y/role-missing` is asked only of the nodes it does not list as `elementRole`.

**What a package tells the checks.** A block cannot say what it is placed on, or that a color is not text, so a package declares it in its `package.json`, beside `native` and `layer`:

```json
"blocks": {
  "a11y": {
    "surface": ["background", "surface"],
    "graphic": ["BHT__Notice.children.icon"],
    "notText": ["BHT__Toggle", "BHT__Toggle.children.thumb"],
    "webComponent": ["BHT__Notice.children.dismiss"],
    "elementRole": ["BHT__Tab", "BHT__TabPanel"]
  }
}
```

- `surface`: the color token, or list of tokens, the package's blocks sit on (a role such as `surface-container-high`, or the custom property `md-sys-color-surface`). A text color on a node with no background of its own, or a `transparent` one (a child's falls through to the root's first), is measured against each of them in both schemes, and a translucent background (`rgba()`) over each, so it is held to 4.5:1 on every surface it is used on and a failure is an error naming the surface. The focus ring outside a node is measured against them too (else against `surface`). A package that declares nothing keeps the `a11y/contrast-unknown` warning.
- `graphic`: key paths (as a finding prints them) of nodes whose `color` draws an icon: held to 3:1 as non-text content (WCAG 1.4.11).
- `notText`: key paths of nodes that draw nothing with their `color`: a state-layer tint through `currentColor`, a scrim, or a glyph shown only over a fill that one variant alone cannot show. Their contrast is not checked, so list only such a node, and say why in a comment beside the color in the block.
- `webComponent`: key paths of nodes the web renders as another component (a `Button` that takes the node's props), which draws its own focus ring and sizes its own target: `a11y/focus-visible` and the target size are not asked of the block for the web. Native is still checked.
- `elementRole`: key paths of nodes of a web-only package that have states and no `role` because the element (`a`, `button`) or Radix gives the role on the web. A web-only node that is not listed is `a11y/role-missing`; a package that ships native declares the role in the block. That holds for a role that needs a name too (`combobox`, `tabpanel`, the other `LABEL_ROLES`): the block declares it and the renderer names the element where it renders, with `a11y: { label }`, `{ labelledBy }` or, when the name comes from outside the props a block gives (Radix, a `<label for>`, the consumer's `aria-label` or `accessibilityLabel`), `{ named: true }`.

A path names a block the package defines and a node that block has, or the build fails, so a declaration cannot go stale and hide a finding. The web and native are read apart: a `web` color or background wins on the web (a token, a hook or a `#hex` there is measured; `inherit`, `none` and `transparent` there set nothing, so the root's or the surface answers; any other text, a `var()` or a gradient, is unknown), native's is the `native` hatch's, else the style's, and a node where the two differ is judged on each platform, the finding saying which. The focus ring drawn inside a node follows the same split: its background is the `web` hatch's on the web and the `native` hatch's on native, each over the base. A text color that is inherited all the way up with no node setting one is unknown, not absent.

**A brand theme.** A package whose app gives the token sheet's colors other values (a brand) declares them in `blocks.theme`, as plain data, light and dark, so each pair is measured with the colors the app renders instead of the token sheet's defaults:

```json
"blocks": {
  "theme": {
    "light": { "color-warning": "#ffffff", "color-warning-surface": "#ab3600" },
    "dark": { "color-warning": "#000000", "color-warning-surface": "#ff5f1f" }
  }
}
```

A key is the token sheet's color token as its custom property name without the dashes, the name `tokens.scss` and `hook()` use (`md-sys-color-primary`, `color-warning-surface`; not `--md-sys-color-primary`, and not a role such as `primary`). A value is a `#rrggbb` color. Both `light` and `dark` are optional, and a token a scheme leaves out keeps the token sheet's value there. A theme that is not an object of `light` and `dark` objects, a key that is not a color token of the token sheet, or a value that is not `#rrggbb` fails the build with an error that names the key. Nothing is read from a file (a brand table, below, is the one file a package can name, as data).

The checks measure the web side of each pair, text contrast and the focus ring, with these values in each scheme. A failure names the declared value (`--color-warning-surface (#ab3600) ... in the light scheme`). A block's `hook("color-warning-surface", fallback)` resolves to the declared value when the theme sets that token, and to its fallback otherwise. A color the checks cannot measure is still `a11y/contrast-unknown`, a warning. Native is measured with the token sheet's values here, since `blocks.theme` is the web's sheet; a package whose app also themes native names a brand table instead, which both platforms read. A finding for a package that ships native says which platform it is on. A theme value is an opaque `#rrggbb`: a token the token sheet gives as a translucent color (`color-warning-surface`) is declared as the solid color it renders as. A package that declares no theme is measured as before.

**A brand table.** An app that shows the registry's colors through a brand on native names the table it hands to `BlockSchemeProvider` in `blocks.brand`, a path to a `.json` file relative to the package (the file the tokens generator writes with `BRAND_NATIVE_OUT=<name>.json`):

```json
"blocks": { "brand": "brand.native.json" }
```

The table is `{ "brand": "behive", "colors": { "light": { ... }, "dark": { ... } } }`, each color a `#rrggbb` under a registry color token or a `brand-` accent, as its custom property name without the dashes. The checks then measure each pair with these colors in each scheme, on the web and on native alike, and a failure names the brand (`... in the light scheme of the behive brand`). On native only a `brand-*` accent hook is read from the brand by its own name; any other hook is measured as the token it falls back to (in the brand's color for that token), as native renders it. `brand` is the table's id (a lower-case name), else the file's name up to its first dot. The setting and `blocks.theme` do not go together: naming both is an error. The file is data and nothing in it runs: it is read as text and parsed with `JSON.parse`. The path must be a `.json` file inside the workspace (the folder with the root `package.json` that lists the workspaces, else the package's own folder), also once its links are followed, no bigger than 256 KB; a key that is not a color token or accent, a value that is not `#rrggbb`, an unknown top-level key or a missing file fails the build with an error that names it.

**Sass load paths for `block convert`.** A package whose stylesheets `@use` a partial through the app's `sassOptions.loadPaths` lists the same folders in its `package.json`: `"blocks": { "sassLoadPaths": ["src/styles"] }`. Each entry is a folder name relative to the package and must stay inside it (an absolute path, a `..` that leaves it, a drive prefix, or a link that leads out of it is an error); a value that is not a list is an error too. The converter does not run the app's `next.config`, so an app that sets `sassOptions.loadPaths` reads this list there and keeps it in one place. Only `block convert` reads it.

The native module's `structure` carries each node's `a11y` (and nothing else of the node), which native `resolveBlock` merges with the variants that are on. A `label` or another runtime key in a definition, a role in a variant and an unknown key are build errors naming the key.

## Converting a component: `block convert`

```bash
block convert src/badge/badge.module.scss            # writes badge.block.ts, rewrites badge.tsx
block convert --dry-run src/badge/badge.module.scss  # prints the block, writes nothing
block convert --root Badge path/to/x.module.scss path/to/x.tsx  # name the root class or the component file
```

It is for a component styled the way the BEhive Tech registry's components were: a `<name>.module.scss` whose classes are BEM (`.Root`, `.Root__child`, `.Root--modifier`) and a component that builds them with `getClassName` from `@behivetech/get-class-name`. It works in any project, a single package outside a workspace and a project with no git repository included. Try it with `--dry-run` first.

- A package that does not list `@behivetech/blocks.core` (in `dependencies`) or the builder (in `devDependencies`) gets it with the range that fits the project: `workspace:*` in a pnpm workspace whose package globs hold a package of that name (the BEhive Tech registry's own layout), else the version installed for the package as a caret range (`^1.2.3`), else the version this builder ships with. A range the package lists already is kept.
- `@behivetech/get-class-name` leaves the `dependencies` when no source file of the package (the component's folder or any folder below the package root) still imports it.
- The search for what still names the stylesheet reads the package itself and, in a workspace, the top folders of its root's package globs (`pnpm-workspace.yaml`, or the root `package.json`'s `workspaces`; the whole root when a glob starts with a wildcard). It skips the files git ignores when the folder is in a git repository, and counts every file when it is not (or when git is not installed).
- Its messages name the commands the project has: `block lint` for the stylesheet-beside-a-block check, and the install of the package manager the lockfile says (`pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, `package-lock.json`), else "your package manager's install".

It takes a component's `.module.scss` and its `.tsx` (`<name>.tsx` beside the stylesheet unless one is given), writes `<name>.block.ts`, rewrites the component, and lists what it moved and what it could not convert, one line each as `<file>:<line>: <level>: <what>`. Before it builds the block it prepares the package, so no manual step comes first: `@behivetech/blocks.core` joins the dependencies and `@behivetech/blocks.builder` the devDependencies (each with the range above, unless the package lists it already: that range is kept), `block check &&` goes in front of `build`, the block's files join `files`, and, in a workspace that holds blocks.core, when the install has not linked it yet, a symlink to the workspace's copy is made in the package's `node_modules` for the build (the install makes the same link; the native renderer's fields, the `react-native` export and `native: true`, stay with the author who writes that renderer). The search for what still names the stylesheet skips the files git ignores in a git repository (a generated docs index that quotes the guide's example is not a reference), and a "written in web" reason keeps the parentheses of the value it quotes. It never overwrites a block file, and `--dry-run` writes and deletes nothing. A whole conversion deletes the stylesheet, after it has taken the stylesheet out of the package's `files` list and searched for what still names it: every source file of the package (`.ts`, `.tsx`, `.js`, `.scss`, `.css`, `.json`, with comments blanked, so `/* x */ import ...` still counts) for `<name>.module.scss` or, as Sass resolves it, `"./<name>.module"`, and the other packages of the workspace (the folders its package globs name) for its published path (`@scope/pkg/<name>.module.scss`) or a relative path through its folder (`../card/card.module.scss`); anything else in other packages (a path built another way) is not searched. A package that `exports` the stylesheet (Card did, for Modal and Drawer, until it became a block: they now `@use` its `card.block.css`) keeps it. Each leftover is listed as `<file>:<line>: left: ...`. An unparseable `package.json` is an error. Exit code: `0` converted whole and the stylesheet deleted, `1` the block exists already or does not build (an accessibility error included, and then the component is not rewritten), `2` usage, `3` the block is written but rules stay in the stylesheet or the component was not rewritten, or something in the package still names the stylesheet, so it stays and `block lint` fails until that is dealt with (it fails while a stylesheet sits beside a block).

**Where `@use` is looked up.** In the stylesheet's own folder and its `node_modules`, the repo root's `node_modules`, then the `node_modules` of the package that owns the stylesheet (any package, as Next resolves it), then the `sassLoadPaths` folders: the new ones come after the old, so nothing that resolved before resolves differently.

**The export name.** The block is exported under its root class's last `__` part in camelCase: `BHT__Tooltip` is `tooltip`, the kebab-case `field-error` is `fieldError` (and `Skip_link` is `skipLink`); the root class string in `defineBlock` stays as written. A reserved word gets `Block` (`switch` is `switchBlock`), and so does a name the block file itself declares: `defineBlock`, `hook`, `css`, `tokens` and the token groups (`.color` exports as `colorBlock` even when the block uses no color tokens). A hook constant made from a custom property (`var(--css, …)`) gets `Hook` in the same cases (`cssHook`, and `primaryHook` when the block's own export is `primary`). A name that is not a plain identifier stops the conversion with an error that says to pass `--root`, and so does a custom property that makes no identifier (`--3d`). A stylesheet with no component call can take a lowercase or kebab root from its first selector, when that selector is a single compound selector.

**How it reads.** Sass compiles the stylesheet (mixins, loops and variables expand, and the report says on which line; the expansion is deliberate: the block holds the compiled result, never the mixin), and the compiled CSS is read with the line each rule was written on, through Sass's source map. Each selector is read as the forms the web builder writes: `.Root`, `.Root__child`, `.Root--mod.Root` (and `.Root.Root--mod`, the same element and specificity), `.Root--mod .Root__child`, with `:hover`, `:focus-visible` and `:active` as states, the `nth` positions and formulas, `:hover .Root__child` as a state that restyles a child, a pseudo-element as `pseudo`, a state with a `:not(...)` as `unless`, a state with a pseudo-element as that state's `pseudo`, and an `@media` that is one of the block's media keys. A kebab-case name becomes the camelCase key (`icon-only` is `iconOnly`) when that key has one spelling.

**How it writes values.** A declaration goes through the builder's own validator. `var(--md-sys-color-primary, ...)` becomes `color.primary` (the hand-written alias fallback gives way to the token's light value; a literal fallback that differs is noted), `var(--x, <a token>)` becomes a `hook`, and `background`, `outline` and `text-decoration` become their longhands. A value the block has no universal form for (`1em`, `currentColor`, `inline-block`, a named color, a `var()` of something that is not a token) is written in `web` as the text it had, with the validator's reason. A declaration that follows a `web` one of its family (`border` then `border-top-color`) stays in `web` so their order holds. A property written twice in one rule (`height: 100vh; height: 100dvh`) has no form in a block, which holds one value of a property: the rule stays in the stylesheet (below).

**What it leaves in the stylesheet, with the file and line:** a rule the block would write before one it beats today (the block writes its rules in a fixed order, so a rule of the same specificity, for the same element and a property in common with a different value, that comes later in the stylesheet would lose; both lines are reported), a rule that combines two modifiers (`.Root--a.Root--b`), a selector that does not start at the root, which includes every ancestor selector (`.Dark .Root`: the converter reports it and does not try to convert it, so you convert it by hand), a rule on `:root:has(.Root)` (a block never sets anything on the document root: a prop turns on a variant whose `print` media entry sets `page`), a state written under two conditions (a state has one `unless`), a modifier name with no single camelCase key (`xs-u-r-l`; `span-3` is `span_3`, a digit after a hyphen), an `@media` that is neither a media key (`maxSm`, `sm` to `xxl`, `reducedMotion`, `print`) nor a parenthesized condition (`screen and (min-width: 30rem)`), a state's or a position's child under a media or `@container` query (the media entry's and the at-rule block's `states` and `nth` nest no children), a property written twice in a rule, a declaration only the web has on a position (an `nth` entry holds style properties only), and every other at-rule (`@supports`, `@font-face`). A pseudo-element, a state or a position under a media query or a container query converts to the named key of that condition (`media.print.pseudo.after`, `media.md.states.hover`, or `states`, `pseudo` and `nth` in the node's `web` block of that name); a state or a position that restyles a child of the block converts to that child's entry under it (`.Root:hover .Root__label` is `states.hover.children.label`, `.Root__row:last-child .Root__cell` is `children.row.nth.last.children.cell`), the declarations only the web has going in that child's `web`. A web-only declaration under a media query goes in that entry's `web` (`print`, `maxSm`, `md`, `reducedMotion`); an `@media (<condition>)` rule that is none of the media keys goes in the node's `web` as an `@media (<condition>)` entry; an `@container` rule goes in the node's `web`; `@page` and `@keyframes` go in the root's. `flex-flow` is split into `flexDirection` and `flexWrap`. Rules written in `web` (`@keyframes`, `@page`, the at-rules of a media query) are listed too, as the builder's own report lists them.

**It never writes a selector key** (what `block lint` fails with `selector-key`). A selector that names the block's own child under the root or a modifier (`.Root .Root__x`, with a state or a pseudo-element after it, also under a breakpoint) is written on that child in `children`, and reported as a move, because the rule loses one class of specificity; it is left in the stylesheet, with the rule that would then win, when another rule for the child would win where it does not today: one of the block's own, or one left in the stylesheet (a fallback, a rule in `@supports`, a rule the converter refused). Every other selector that reaches another node (a bare element, `*`, a class another component renders, a sibling or a position, a second modifier class on a node, a repeated root class) stays in the stylesheet, is listed with where its styles go by hand (a child, a variant, `gap` or `nth`, a prop or the `styles` override of the other component), and the run exits `3`.

**The component.** `getClassName` becomes `useBlock` with the same variants (`resolveBlock` for an `async` component, which cannot call a hook: `const { root: rootProps, child: childProps } = resolveBlock(...)`) (a quoted kebab key is written as its camelCase key, a computed one is kept), `className={rootClass}` and `className={getChildClass("x")}` become the spread of the props (a component split across files, such as the gallery lightbox, whose `<name>.tsx` makes no `getClassName` call: the one file that names the stylesheet and binds the root class is rewritten, and a note names the others, which are changed by hand), the stylesheet import becomes `import "./<name>.block.css"` and the block's, a modifier key built from a prefix and a number (``[`span-${n}`]: true``) becomes ``[`span_${n}`]: true`` (the underscore is the hyphen in the class), and one written ``[`tone-${tone}`]: true`` becomes a lookup constant from each value to the block's camelCase variant (`TONE_KEYS[tone]`), because `resolveBlock` skips a key that is not a variant's name, over every value the prop's type allows (a value with no rule gets an empty variant, so the lookup is complete; the type is read with the compiler), and one whose values are not all known (a `string` type) or a key built another way leaves the component alone with a note, exit `3`; a child written `"loading-text"` is written as the block's `"loadingText"`; a key that is a bare variable (`[size]: true`) is kept and a note asks you to check its values; the component takes the `styles` override out of its props, so it never reaches the DOM through `...rest`: `styles?: StylesFor<typeof <block>>` is added to its props interface, `styles` to the destructured parameter and `{ className, styles }` to the `useBlock` call (a component whose props are not a destructured parameter typed by an interface written in the file is left alone, with a note, because `block lint` requires it); and every other attribute is left as it is, so the markup changes only by the `aria-*` attributes a state-named variant adds (`aria-disabled`, `aria-busy`, ...) and the component's spec is meant to pass unchanged. A component that uses the classes another way, has a `getClassName` option with no block form, or is converted with rules left in the stylesheet is left alone, and a note says why.

**What it does not do.** It sets the `a11y` key a state-named variant requires (`disabled`, `loading`, `selected`, ...) and no role: the `a11y.role` of an interactive root or child and the `label` a role needs are yours, and a note on every conversion says so. After writing it builds the block and prints the accessibility findings, which fail `block build` until fixed (a color pair the stylesheet's own colors make unreadable is one). It writes no `native` hatch and no native renderer.

## Starting a component: `block new`

`block new <name> [folder] [--prefix <Prefix>] [--client]` writes a new component from the templates this package ships, in `<folder>/<name>/` (the current folder when none is given):

```bash
block new status-chip src/components
block build src/components/status-chip
```

```
src/components/status-chip/
├─ status-chip.block.ts          the block: a root with a few styles, in the defineBlock call
├─ status-chip.tsx               the web renderer: takes `className` and `styles`, spreads what useBlock returns
├─ status-chip.spec.tsx          its test (Vitest with `globals` on, and Testing Library; its `./<name>.js` import resolves under Vite)
├─ status-chip.native.tsx        the React Native renderer: takes `style` and `styles`
└─ status-chip.native.spec.tsx   its test (jest-expo and @testing-library/react-native)
```

- **The name** is kebab-case (`status-chip`). The component is `StatusChip`, the block `statusChip`, the root class `StatusChip`. `--prefix Acme` makes the root class `Acme__StatusChip`; the prefix is letters, digits and underscores, starting with a letter.
- **Web-only packages** (`"blocks": { "native": false }` in the nearest `package.json`) get no native renderer or spec, as `block build` writes no native module there.
- **`--client`** puts `"use client";` at the top of the web renderer (a Next app's client component).
- **It never overwrites.** When any of the files exists, nothing is written and the command exits with 2. It writes only the files above, in the folder it makes (a link in place of that folder is refused, and a write that fails is undone); a name with a `/`, a `..` or a capital letter is refused, and so is one that would not compile as code, such as a reserved word (`delete`, `new`) or a name the files use themselves (`view`, `text`, `use-block`).
- **Next**, run `block build` on the folder: it writes the `<name>.block.css`, `<name>.block.web.ts` (and `<name>.block.native.ts`) the renderers import. Then edit the block and the JSDoc of the web renderer. The package files (`package.json`, the bundler's config) stay with your setup. The project needs `@behivetech/blocks.core`, `react` and, for the native files, `react-native`.

The templates are also exported, `@behivetech/blocks.builder/new` (`blockFiles`, `scaffoldBlock`, `componentNameProblem`), so a generator of your own can write the same files. This repository's registry and platform component generators write the block, renderers and specs from these same functions, so what `block new` writes and what they write cannot differ.

## Linting blocks: `block lint`

`block build` checks a block's values; `block lint` checks what neither the types nor the build see: how a block file and its component are written. It reads syntax only (no type checker), so it is fast enough for a commit hook. It takes the folders to read (the current one when none is given), reads every folder under them that holds a `.ts`, `.tsx`, `.module.scss` or `.css` file, skips the folders `block build` skips, and prints one line per finding:

```
src/card/card.tsx:7  styles-not-passed  useBlock is called without the component's `styles` prop: ...
```

It exits `1` when there is a finding, `2` when its settings cannot be read, and `0` after printing `Block conventions: <n> block files in <n> folders OK`.

| Rule                       | What it finds                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `definition-outside-call`  | a definition that is not an object written inside the `defineBlock(...)` call (a variable, a spread, a computed key), which the builder cannot read                                                                                                                                                                                                                                                                                                        |
| `block-file-exports`       | a `*.block.ts` file that exports anything but blocks, or a block it does not export                                                                                                                                                                                                                                                                                                                                                                        |
| `block-outside-block-file` | `defineBlock` called in a file that is not `<name>.block.ts`, where the builder does not look                                                                                                                                                                                                                                                                                                                                                              |
| `definition-in-renderer`   | a renderer (any file that is not a `*.block.ts`, a generated module or a test) that imports the block itself, `./<name>.block`, in any form (`import`, `export … from`, `import()`, `require`, relative or aliased); `import type` is allowed, and only specs and tests may import the definition (an example file may not). Import `./<name>.block.web`, or `./<name>.block.native` in a native file, so the browser bundle holds no style value or token |
| `wrong-platform-module`    | a web file that imports `./<name>.block.native` (it loads `react-native` into a web bundle), or a native file that imports `./<name>.block.web` (it holds no styles); a file is native when it is a `.native.tsx`, imports `@behivetech/blocks.core/native`, or belongs to a package that depends on `react-native` or `expo` and on neither `react-dom` nor `next` (as a dependency or a peer dependency)                                                 |
| `block-import-path`        | a block imported by a path that is not relative (`@/card.block`), so what the file does with it cannot be checked                                                                                                                                                                                                                                                                                                                                          |
| `class-outside-spread`     | `className` or `style` set by hand on an element of a block component: they come only from spreading `rootProps` or `childProps("name")`                                                                                                                                                                                                                                                                                                                   |
| `styles-not-passed`        | a `useBlock` call, or a `resolveBlock` call inside a function (an async server component), that does not pass the component's `styles` prop, whether the block is defined in the component's folder or imported from another folder of the package: the override would reach the DOM through `...rest`                                                                                                                                                     |
| `inside-not-a-block`       | an `inside` entry whose `block` is not a block definition imported into the file (a string, a computed value, a name written in the file, a type-only import, the generated `.block.web` module), or is imported from a package the file's package does not declare (or whose `package.json` is not known), or by a relative path that leaves the package                                                                                                  |
| `scss-and-block`           | a component with both a block and a `.module.scss`, or a component file that imports one                                                                                                                                                                                                                                                                                                                                                                   |
| `unused-block`             | a block that no component in the package imports                                                                                                                                                                                                                                                                                                                                                                                                           |
| `unused-child`             | a child the block declares that no component asks for with `childProps("name")` (or `child("name")` of `resolveBlock`)                                                                                                                                                                                                                                                                                                                                     |
| `unused-variant`           | a variant the block declares that no component passes                                                                                                                                                                                                                                                                                                                                                                                                      |
| `hand-written-css`         | a `.css` file beside a block other than the `<name>.block.css` the build writes, unless the settings list it                                                                                                                                                                                                                                                                                                                                               |
| `block-beside-route`       | a block, or a `.block.css`, in a route folder (below)                                                                                                                                                                                                                                                                                                                                                                                                      |
| `web-only-block-in-native` | a native file (`*.native.tsx`) that imports a block of a package whose `package.json` says `"blocks": { "native": false }`, or a component of another workspace package that is web-only; the nested folders of the package are covered too                                                                                                                                                                                                                |
| `cross-package-css`        | a component that imports another package's stylesheet (a workspace package of any scope, or a relative path out of its own folder), or a `tsup.config.ts` that bundles one through `noExternal`, unless the settings list it                                                                                                                                                                                                                               |
| `selector-key`             | a key of `web`, at any depth, that starts with `&` (or is another selector: a pseudo, a class, a combinator, `":root:has(&)"`), unless the file is listed in `reachingSelectors` and the count is within its `keys`; the message says where the style goes instead                                                                                                                                                                                         |
| `stale-reaching-selectors` | a `reachingSelectors` entry whose file has fewer selector keys than `keys` (lower it, or remove the entry at zero), does not exist, or is in a folder the lint never reads                                                                                                                                                                                                                                                                                 |
| `web-not-in-place`         | a value in `web` that is not a plain object written in place (a cast, `satisfies`, parentheses, a variable, a call), or an entry that is not a plain `key: value` pair (getter, method, shorthand): the lint cannot read the keys under it, so it fails closed                                                                                                                                                                                             |
| `media-condition-named`    | an `@media` or `@container` string key whose condition a named `media` key already writes (`"@media (min-width: 48rem)"` is `md`); the file list does not excuse it                                                                                                                                                                                                                                                                                        |
| `unreadable-package-json`  | a `package.json` in a folder that is not valid JSON, so the packaging rules cannot be read                                                                                                                                                                                                                                                                                                                                                                 |

The checks follow a block through renamed and namespace imports, and a result passed on to a helper, a spread or a returned value is never judged unused. A block counts as used wherever the package imports it, including from another folder (`../card/card.block`): the files of the package that mention a block are read for what they ask of it. A name a component computes (a variant under a computed key) counts when it is written as a string in the component's files.

**Route folders.** In a package that depends on Next or Expo Router, a folder named `app` or `pages` at the package's root, or directly under its `src`, holds route files and plain code only: `block-beside-route` fails a block there, and the page's markup belongs in a component outside it that the route file renders. A folder such as `src/apple` or `src/components/app`, and a package with neither dependency, has no route folder. A package that depends on Next, Expo or Expo Router is an app: it is left out of `cross-package-css`, since an app imports each package's `styles.css`.

**Settings.** The lists are empty by default, and are set in the `"blocks"` member of the `package.json` of the workspace root (the nearest folder with a `pnpm-workspace.yaml` or `workspaces`; the current folder's `package.json` outside a workspace):

```json
{
  "blocks": {
    "lint": {
      "appFolders": ["apps/*"],
      "crossPackageCss": {
        "@acme/modal": { "modal.tsx": ["@acme/card/card.block.css"] }
      },
      "handWrittenCss": {
        "src/legacy/legacy.media.css": "moves into the block, #12"
      },
      "reachingSelectors": {
        "src/markdown/markdown.block.ts": {
          "reason": "styles the HTML a Markdown renderer writes",
          "keys": 9
        }
      }
    }
  }
}
```

- `crossPackageCss` lists, by package name and then by the component file that imports it (a file in the package's root folder, the one that holds its named `package.json`; a nested folder has no exception, so a file there with the same name is reported), the other-package stylesheets it may import and bundle with `noExternal`. A package that renders another package's component and carries its stylesheet, so its own `styles.css` works alone, is the usual case.
- `handWrittenCss` lists the `.css` files allowed beside a block, by path from the workspace root, each with the reason.
- `reachingSelectors` lists the block files whose `web` may keep selector keys, by path from the workspace root, each as `{ "reason", "keys" }`: the reason, and the number of selector keys the file has today. More keys than `keys` fail (`selector-key`, naming the new count); fewer fail as stale, so the list only shrinks. A block styles only its own nodes, so a `web` key that starts with `&` fails (`selector-key`); the one lasting exception is a file whose HTML an engine writes (Markdown output, a rich text editor), and each entry is an owner's decision. A project that is still migrating lists the files it has not reached yet, each with the issue that migrates it, and shortens the list as it goes; an entry whose file has fewer keys than recorded, is gone, or sits in a folder the lint never reads fails (`stale-reaching-selectors`). A `web` value the lint cannot read (not a plain object written in place) fails closed (`web-not-in-place`). What goes instead of a selector key: a child's styles on the child, a prop or a variant on the owning component, a provider, the component's own `media` entry. Named keys for a node's own pseudo-elements, states, `:not(...)` and positions (`pseudo`, `states` with `unless`, `nth`) and for an ancestor's variant (`inside`) are what goes instead.
- `appFolders` says where the apps are, as folders from the workspace root where `*` is one folder name (`["apps/*", "apps/platform/*"]`). Left out, each package's own `package.json` decides what is an app and what is a route folder (above). Given, the location decides both, found from the checked folder's own place (the folder or its nearest ancestor that matches), so a `package.json` added inside a route folder changes nothing: a folder is in an app, and its `app` and `pages` folders under that app are route folders, when it is under a matching folder, and a library elsewhere that depends on `next` or `expo` (an auth package, a test harness) is neither. A monorepo that keeps such libraries beside its apps sets it, so the findings do not depend on a library's dependencies.

A setting of the wrong shape, or a root `package.json` that is not valid JSON, exits `2` with the file and the key, rather than lint with no exceptions.

From a script, `import { lintFolders, foldersUnder, readLintSettings } from "@behivetech/blocks.builder/lint"` (its own entry, because it loads the TypeScript compiler): `lintFolders(folders, { root, settings })` returns the findings (`{ folder, file, line, rule, message }`), `foldersUnder(folder)` lists the folders `block lint` would read, and `checkBlockFolder(files, context)` checks one folder given as `{ name: text }`. A folder or file argument that does not exist, and an option, exits `2` with the reason, so a misspelled folder in a CI step fails instead of checking nothing.

## From a script

The steps behind the command are exported, for a build script of your own. The package is ES modules only.

```ts
import {
  buildBlockFile,
  findBlockFiles,
  isBlockFileCurrent,
  renderBlockFile,
  watchBlocks,
} from "@behivetech/blocks.builder";
import { convertStylesheet } from "@behivetech/blocks.builder/convert";
```

`findBlockFiles(folder)` lists the `<name>.block.ts` files under a folder, `buildBlockFile(file)` writes a file's CSS and native module and answers `"written"` or `"unchanged"`, `renderBlockFile(file)` returns the CSS without writing it, `isBlockFileCurrent(file)` is the check, and `watchBlocks(folders, reporter)` is the watch. `convertStylesheet(options)` returns the block and the rewritten component as text and writes nothing. A definition the builder refuses throws a `BuildError` (exported) naming the file and the key; a failed accessibility check throws an error named `A11yError` with one line per finding.
