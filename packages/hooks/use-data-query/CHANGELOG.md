# @behivetech/hooks.use-data-query

## 1.0.3

### Patch Changes

- ee18600: Examples: the Card, DropdownMenu, Modal, Toast, Tooltip, useDataQuery, ConfirmDialog and EmptyState examples render the registry Button, with the variant a reader would expect, instead of a plain browser button.

## 1.0.2

### Patch Changes

- 7538644: Dependency ranges raised to the current minor and patch releases: TipTap 3.35.0 (rich text editor), react-hook-form ^7.92.0 (form provider), @tanstack/react-query ^5.108.4 (useDataQuery), and prettier ^3.10.1, sass ^1.108.2, postcss ^8.5.33 and tsx ^4.23.15 (blocks builder). `@behivetech/styles` is released with the styled rich text editor.
- 6ebfcd3: Republished through npm trusted publishing; no code change.

## 1.0.1

### Patch Changes

- ae2703d: The repository's folders moved: `packages/` holds what is published, a component at `packages/<category>/<name>`. Each moved package names its new folder in `repository.directory`; nothing a package exports or ships changed.

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Patch Changes

- 06cf341: Ship a `"use client"` directive at the top of `dist/index.js` and `dist/index.cjs`, so a Next app imports this interactive component directly instead of through its own client re-export file. The rich text editor marks only its `index` entry; the `rich-text` entry stays server-safe. Nothing changes for an app that already re-exports it from a client file.

## 0.1.2

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.

## 0.1.1

### Patch Changes

- b12f0c9: Dependency updates: Radix UI (checkbox 1.4, dialog 1.3, dropdown-menu 2.2, select 2.4, slot 1.5, switch 1.4, toast 1.3, tooltip 1.4), react-hook-form 7.91, TipTap 3.33 and TanStack Query 5.107. No API changes. TipTap 3.33 brings prosemirror-view 1.42.6 or later, which fixes a paste XSS (GHSA-c8x8-7fp4-3x9w). In the rich-text editor, Tab at the start of a paragraph right after a list now moves that paragraph into the list (TipTap's list keymap, from 3.30) instead of moving focus out of the editor.

## 0.1.0

### Minor Changes

- b2e862d: `useDataQuery` takes a `refetchInterval` (a delay, `false`, or a function that gets the last data and picks the next delay) so a read can check again on a schedule while it is enabled. Additive: reads without it behave as before.
- 35c3f28: New hook package: `useDataQuery` and `useCursorQuery`, the one wrapper over TanStack Query for the apps. `useCursorQuery` loads a keyset-paged list one page at a time: the first page comes from the caller, only later pages are cached in memory, a failed page keeps the rows and waits for `retry`, and a row seen twice is kept once. `DataQueryProvider` mounts the cache so an app never imports the query library, and `useInvalidateData` drops cached lists by key prefix after a change. `@tanstack/react-query` is a regular dependency of the package, not a peer, so an app installs one package. The later pages of a list stay cached for 30 seconds after it unmounts.
