# @behivetech/forms.form-provider

## 1.0.5

### Patch Changes

- b26973b: The package's `files` list no longer names `form-provider.module.scss`, a file that no longer exists.

## 1.0.4

### Patch Changes

- cbb3f3f: README: the Usage examples put a 1rem gap between the fields and the Save button.

## 1.0.3

### Patch Changes

- ee18600: Examples: the Form and FormFieldManaged examples put a 1rem gap between their fields and the submit button, which no longer sit directly under one another.

## 1.0.2

### Patch Changes

- 7538644: Dependency ranges raised to the current minor and patch releases: TipTap 3.35.0 (rich text editor), react-hook-form ^7.92.0 (form provider), @tanstack/react-query ^5.108.4 (useDataQuery), and prettier ^3.10.1, sass ^1.108.2, postcss ^8.5.33 and tsx ^4.23.15 (blocks builder). `@behivetech/styles` is released with the styled rich text editor.

## 1.0.1

### Patch Changes

- ae2703d: The repository's folders moved: `packages/` holds what is published, a component at `packages/<category>/<name>`. Each moved package names its new folder in `repository.directory`; nothing a package exports or ships changed.

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Patch Changes

- 06cf341: Ship a `"use client"` directive at the top of `dist/index.js` and `dist/index.cjs`, so a Next app imports this interactive component directly instead of through its own client re-export file. The rich text editor marks only its `index` entry; the `rich-text` entry stays server-safe. Nothing changes for an app that already re-exports it from a client file.
- 570e118: Remove the `./styles.css` export: the package has no styles and never built that file, so importing it failed. Nothing in the repo imported it.

## 0.1.9

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.

## 0.1.8

### Patch Changes

- b12f0c9: Dependency updates: Radix UI (checkbox 1.4, dialog 1.3, dropdown-menu 2.2, select 2.4, slot 1.5, switch 1.4, toast 1.3, tooltip 1.4), react-hook-form 7.91, TipTap 3.33 and TanStack Query 5.107. No API changes. TipTap 3.33 brings prosemirror-view 1.42.6 or later, which fixes a paste XSS (GHSA-c8x8-7fp4-3x9w). In the rich-text editor, Tab at the start of a paragraph right after a list now moves that paragraph into the list (TipTap's list keymap, from 3.30) instead of moving focus out of the editor.

## 0.1.7

### Patch Changes

- 0e4857f: Ship `form.tsx` in the package `files`, so the published `index.ts` resolves its import.

## 0.1.6

### Patch Changes

- 0c52e51: Each published package now says what it is and where its docs are: `description` from the README's first paragraph, and `homepage` plus a `Docs:` line in the README pointing at the package's page on the docs site, all applied at publish time from one source. Seven READMEs that still said "TODO" have a summary; `@behivetech/atoms.stat` and `@behivetech/cms.base-styles` have a README at all; the hand-written props tables are gone from the READMEs, since the Props tab on the site is generated from the interface.

## 0.1.5

### Patch Changes

- c733fc5: Published to the public npm registry (registry.npmjs.org, access public, with provenance) instead of GitHub Packages. Install with no registry configuration: `pnpm add @behivetech/atoms.button`. The versions already on GitHub Packages stay there; nothing in the packages changed.

## 0.1.4

### Patch Changes

- e3bf015: Live examples are `<name>.example.tsx` (was `<name>.composition.tsx`), following template 0.4.0 of the component registry: the published `files` list and the docs site's Examples tab use the new name. No component code changed.

## 0.1.3

### Patch Changes

- dcbb801: README code samples are complete, runnable examples: each declares the state, data or handler it uses, so the registry site renders them live and they copy-paste as working code. No component code changed.
- 726a7ab: The component registry is now the bht-component-registry template, adopted into this repo: every package lives at `registry/behivetech/<category>/<name>` and builds with the template's shared env. Published output is the same code; the class-name helper is bundled into each package instead of being a runtime dependency on `@behivetech/get-class-name`, the tarball now ships `README.md`, the source, the compositions and a `docs.json` the docs site reads, and each package declares `license: MIT`.

## 0.1.2

### Patch Changes

- f8c57db: Generate TypeScript declarations once per build instead of once per format.

  `dist/index.d.cts` is no longer emitted. Nothing referenced it: each package's `exports["."].types` points at `dist/index.d.ts`, which is unchanged and still covers both the `import` and `require` conditions. There are no API, type, or runtime changes.

## 0.1.1

### Patch Changes

- 0e22d45: Adding react hoook form with form item managed and a couple oof fixes

## 0.1.0

### Minor Changes

- 210f9a4: 36: Move editor, registry, and renderer into cms-admin

### Patch Changes

- cbe4e02: 36: MCP server, agents and other various fix
