# @behivetech/molecules.confirm-dialog

## 1.1.7

### Patch Changes

- @behivetech/atoms.modal@1.1.7

## 1.1.6

### Patch Changes

- Updated dependencies [41e3368]
- Updated dependencies [5787871]
  - @behivetech/atoms.button@1.2.1
  - @behivetech/blocks.core@0.4.1
  - @behivetech/atoms.modal@1.1.6

## 1.1.5

### Patch Changes

- 91481e3: The native module of each component now records the token every color property reads, so a brand on React Native recolors it by name: where two tokens share a registry color (`outline-variant` and `surface-variant` in Dark, `surface-container-highest` and `surface-variant` in Light) each keeps its own color. Without a brand nothing renders differently.
- 5db1ccc: Import the generated structure-only web module of the block (`<name>.block.web`) instead of its definition, so a web bundle no longer carries every style value and token of the block, and ship that module in the package. The module leaves out what the web runtime never reads: a variant with nothing to say is `sm: {}`, and only a variant's child copy that carries an `a11y` is listed.
- Updated dependencies [c2f4f83]
- Updated dependencies [c7ce710]
- Updated dependencies [91481e3]
- Updated dependencies [07f1968]
- Updated dependencies [fb5b297]
- Updated dependencies [cebab1e]
- Updated dependencies [8125b46]
- Updated dependencies [0d69bf5]
- Updated dependencies [5db1ccc]
- Updated dependencies [91481e3]
- Updated dependencies [5db1ccc]
- Updated dependencies [2db7460]
- Updated dependencies [d895db1]
- Updated dependencies [e912be3]
- Updated dependencies [8fbdc30]
  - @behivetech/blocks.core@0.4.0
  - @behivetech/atoms.button@1.2.0
  - @behivetech/atoms.modal@1.1.5

## 1.1.4

### Patch Changes

- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0
  - @behivetech/atoms.button@1.1.3
  - @behivetech/atoms.modal@1.1.4

## 1.1.3

### Patch Changes

- 06058bf: Modal, Drawer and ConfirmDialog return focus to the control that opened them when they close and focus was lost, by Escape, the close button, a click outside or the page unmounting them. Before, focus fell to the page body, because Radix returns focus only to its own `Dialog.Trigger`, which a dialog its caller mounts does not have. Focus the page moved itself on close, to a new row or an error notice, or that the user put in a field outside a drawer without a backdrop or on page text a browser does not focus, stays where it is. The opener is the control a pointer pressed just before the dialog opened, since Safari and Firefox on macOS and every iPhone browser do not focus a button on a click or a tap, else the element that had focus. Drawer takes `onCloseAutoFocus`, as Modal does, to send focus elsewhere. The focus return is the new `@behivetech/hooks.use-return-focus` package, which both depend on.
- Updated dependencies [06058bf]
  - @behivetech/atoms.modal@1.1.3
  - @behivetech/atoms.button@1.1.2

## 1.1.2

### Patch Changes

- ee18600: Examples: the Card, DropdownMenu, Modal, Toast, Tooltip, useDataQuery, ConfirmDialog and EmptyState examples render the registry Button, with the variant a reader would expect, instead of a plain browser button.
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
  - @behivetech/atoms.modal@1.1.2
  - @behivetech/blocks.core@0.2.0
  - @behivetech/atoms.button@1.1.2

## 1.1.1

### Patch Changes

- f2cec4c: ConfirmDialog pads its panel on the web: the message and the buttons no longer touch the dialog's edges.
- Updated dependencies [ebbb7ea]
- Updated dependencies [9a48cc5]
- Updated dependencies [6ebfcd3]
  - @behivetech/atoms.button@1.1.1
  - @behivetech/blocks.core@0.1.1
  - @behivetech/atoms.modal@1.1.1

## 1.1.0

### Minor Changes

- 1af61bc: FormField, the icon base (`createIcon`), ConfirmDialog, FileDropzone, ImageCard, PageHeader, PageState and the RichTextEditor's toolbar and link dialog are block components: one definition (`<name>.block.ts`) writes the CSS, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. FormField, FileDropzone, ImageCard, PageHeader, PageState, ConfirmDialog and the icons take the `styles` override (the toolbar and link dialog are internal to the editor). FormField also has a React Native renderer. The `./styles.css` exports and the public props do not change. The icon base, ConfirmDialog, FileDropzone, ImageCard, PageHeader, PageState and the editor get their React Native renderers in later changes of this release: the icons with react-native-svg, and the molecules once Modal, Link and QrCode render on native.
- 1af61bc: ConfirmDialog, PageHeader, PageState, ImageCard, QrCard, FileDropzone and RichText have a React Native renderer under the `react-native` export condition, built from the same blocks, and compose the native renderers of the components they are made of (ConfirmDialog the native Modal and Button, QrCard and ImageCard the native Card, PageState the native Spinner). Each takes the web's props, with `style` in place of `className` and without `headingLevel` (React Native has one heading role); each README lists the rest. PageState moves the screen reader's focus to the title of an error and announces `loading` on iOS. ImageCard takes an `Image` element as `media`, swaps it for an icon when it calls `onError`, and has `href` and `onPress` in place of `linkComponent`. FileDropzone is a button that opens the device's file picker through `expo-document-picker`, a new optional peer dependency of that package, and reports `{ uri, name, size, mimeType }` files. On native the rich text package exports the read-only `RichText` alone, from the main entry and from `/rich-text`: it draws the HTML the web editor stores (paragraphs, headings, bold, italic, lists, the checklist, quotes, links, images and line breaks). `RichTextEditor` is not exported under the `react-native` condition until editing exists there (#654): editing stays on the web, where TipTap runs. `createComponentConfig` and its native declarations read `tsconfig.native.json` ahead of `tsconfig.json`, for a package whose native renderers compose other registry components and so need their native types without the web files in the same program. The web renderers and their CSS are unchanged. `@behivetech/blocks.core/native` exports `holdsText`, which the native renderers use to decide whether a slot is wrapped in a `Text` (Table now uses it instead of its own copy).

### Patch Changes

- ae2703d: The blocks debt sweep: what a first pass on a phone and the reviews of the blocks epic left open.

  Visible on the web:

  - **Card, Modal and Drawer: the header lines up with the body.** With `padding` `sm`, `md` or `lg` the header's left and right padding is the body's (0.75rem, 1.25rem, 2rem), so the title starts where the content does; it kept 1.5rem whatever the padding. With `padding="none"` the header still has 1.5rem. `--card-header-padding-inline` is a new custom property of Card for a card that pads nothing whose content pads itself; Modal sets it when it has a `footer`.
  - **PrintDocument: a contents entry** shows the focus ring of the registry's links when it is reached with the keyboard (it had the browser's own) and takes a click in a 24 px tall area.
  - **New label props, for translation, with the same defaults as before:** Modal `dialogLabel` ("Dialog", the name of a modal with no title), Drawer `closeLabel` ("Close") and `dialogLabel` ("Dialog"), Toast `dismissLabel` ("Dismiss").

  The compiled CSS also changes in three places that draw the same: Button's root says the default size's minimum (`min-height` and `min-width` of 2.5rem, which every size variant already overrides), TextField and Textarea write their `line-height` after their other declarations, and FormField no longer writes a `.BHT__FormField__label-row` rule that no web element used.

  On React Native:

  - **Text given to a component is drawn in the component's color.** React Native has no text inheritance and renders raw text only inside a `Text`, so a string passed to Card rendered black in both color schemes at best, and threw at worst. Card, Modal (content, footer and icon), Drawer (content and icon), TabPanel, Page, SidebarLayout and Sidebar now draw text children (a string or a number, alone or in a list or a fragment) in a `Text` of their own, in their text color and the body type; EmptyState does the same for a list or a fragment, and a DropdownMenu item for an icon given as text. An ImageCard's `meta` given as text takes the card's text color (it had none, so it was black in the dark scheme). A `Text` of the app's own still gets nothing from the component: give it a color.
  - **Checkbox is a 20 dp box in a 44 dp press target** (it was 16 dp), and **Toggle a 44 by 44 dp target**, both reached through `hitSlop` with no room taken in the layout. React Native never extends a hit area past the parent's bounds, so give the control that room where it sits at a parent's edge. A standalone Link and a PrintDocument contents entry are 44 dp tall through padding of their own.
  - **TextField keeps its text centered while you type on iOS:** it has no `lineHeight` on native (a one-line iOS input with one drops its text to the bottom), and is at least 44 dp tall. Textarea has none either, so its first line starts right under the padding. TextField and Textarea show the web's focus look and take `disabled` (or `editable={false}`), which dims the field and announces it as disabled.
  - **`invalid` is announced.** React Native has no invalid state, so Checkbox, TextField, Textarea, Toggle and Select say `invalidLabel` ("Invalid entry"; a new prop, for translation) in their accessibility hint, before a hint of your own.
  - **Your handlers and `hitSlop` are kept.** Toggle, Tab, Select and FileDropzone call your `onPressIn`, `onPressOut`, `onHoverIn`, `onHoverOut`, `onFocus` and `onBlur` after the block's own (the block's replaced them), and a `hitSlop` you pass wins over the block's there and on Button and Checkbox. A controlled Tabs keeps no state of its own. NavItem takes the `role` you pass.
  - **`useBlock` on native takes a `hitSlop`** in its options, which replaces the block's on the root, and **`pressHandlers(props)`** (`@behivetech/blocks.core/native`) picks a component's `onPressIn`, `onPressOut`, `onHoverIn`, `onHoverOut`, `onFocus` and `onBlur` out of its props for `handlers`, leaving a `null` one out. Button, Checkbox, Toggle, Tab, Select, FileDropzone and NavItem use both.
  - **Modal takes a `role`** (`dialog` or `alertdialog`), and ConfirmDialog is an `alertdialog`. Modal and Drawer take the new label props above, and their header lines up with padded content.
  - **Gallery draws its tiles in a `FlatList`**, so a long gallery mounts its rows a few at a time. `scrollEnabled` (new, off by default) makes the gallery the scroller, which keeps only the rows near the window mounted.
  - **HeroBanner draws its image with a plain `Image`** under the scrim and the content: React Native's `ImageBackground`, which it used, is deprecated and warned on every first render. The look is the same.
  - **HeroBanner's secondary call-to-action outline is translucent on native**, at the web's 70% of `onScrim` (the new `color.onScrimOutline` token), where it was fully opaque.
  - **ImageCard and QrCard no longer grow a screen's scroll range on native.** Their percentage height, which fills a grid cell on the web, is web only: inside a `ScrollView` it was measured against the scroll content and made it taller at every layout.
  - **A Card inside a Modal's content keeps its own header inset**: the panel's header padding no longer reaches a card in the body. **SidebarLayout draws a `sidebar` or `topbar` given as text** in a themed `Text`.
  - **PageState centers a text icon in its disc on native**, at a size that reads, and **Select's chevron is drawn whole** in a box its line fits.
  - FormField no longer announces the error of a field that mounts with one under React's StrictMode. Notice's success and warning stripes read the new tokens (the same colors). The RichTextEditor package builds no unused `sanitize.native.js`.

  Tokens and the builder:

  - **`tokens.color.success` and `tokens.color.warning`** (`@behivetech/blocks.core/tokens`): the vivid status tones, `--color-success` and `--color-warning`, which the token sheet already declared. A stripe or a border, never text.
  - **`tokens.color.onScrimOutline`** (`--color-on-scrim-outline`): `onScrim` at 70%, the outline of a control over an image under a scrim, one resolved value in both schemes. HeroBanner's secondary call-to-action draws its native outline with it.
  - **`invalidHint`** (`@behivetech/blocks.core/native`): the accessibility hint of a native control that can be invalid.
  - **The block build ends with no accessibility warning, and `pnpm verify` runs `block check --strict`.** A package's `blocks.a11y` takes two more keys: `nativeAnnounced`, the keys with no native prop that its native renderer announces itself, and `declared`, the reason for a warning or a note the build cannot settle (text over a photo, system colors, a target whose size is its text or its grid cell), which is then listed as a note. A declaration that matches no finding fails the build, and an error is never declared away. A variant named `indeterminate` that sets `checked: "mixed"` is no longer a warning. Blocks that had a state and no role declare it (NavItem, the HeroBanner call-to-action, the Gallery tile, the PrintDocument contents entry), and Modal, Drawer, QrCode and the icons declare the surfaces they sit on.
  - The packaging rule of `pnpm check:blocks` reads `import()`, `require()` and `import x = require()` too. `createComponentConfig`'s `native` takes a list of the entries to build for React Native.

  `@behivetech/tokens`, `@behivetech/env` and `@behivetech/get-class-name` declare their license (MIT), as the other packages do.

- Updated dependencies [ae2703d]
- Updated dependencies [159ee29]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [ae2703d]
  - @behivetech/blocks.core@0.1.0
  - @behivetech/atoms.button@1.1.0
  - @behivetech/atoms.modal@1.1.0

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Patch Changes

- 06cf341: Ship a `"use client"` directive at the top of `dist/index.js` and `dist/index.cjs`, so a Next app imports this interactive component directly instead of through its own client re-export file. The rich text editor marks only its `index` entry; the `rich-text` entry stays server-safe. Nothing changes for an app that already re-exports it from a client file.
- Updated dependencies [06cf341]
- Updated dependencies [ece1035]
- Updated dependencies [af02f79]
  - @behivetech/atoms.modal@1.0.0
  - @behivetech/atoms.button@1.0.0
  - @behivetech/get-class-name@1.0.0

## 0.2.10

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
  - @behivetech/atoms.modal@0.4.3
  - @behivetech/get-class-name@0.1.0
  - @behivetech/atoms.button@0.5.2

## 0.2.9

### Patch Changes

- Updated dependencies [b12f0c9]
  - @behivetech/atoms.button@0.5.1
  - @behivetech/atoms.modal@0.4.2

## 0.2.8

### Patch Changes

- Updated dependencies [00e81c9]
  - @behivetech/atoms.modal@0.4.1

## 0.2.7

### Patch Changes

- Updated dependencies [5593d1c]
  - @behivetech/atoms.modal@0.4.0

## 0.2.6

### Patch Changes

- b356876: `Button`'s `ghost` label colour is now read from the `--button-label-color` custom property, defaulting to `primary` so an existing ghost button renders as before. A raised surface sets it on its own class when `primary` is under 4.5:1 (4.02:1 on the-behive's Dark `surface-container-high`; the default tokens give 8.43:1). `ConfirmDialog` sets it to `secondary` for Cancel: 12.87:1 in Dark and 5.40:1 in Light with the-behive's tokens. Inside a `Modal` or `Drawer`, set the property through their `className` or on a class inside the body, because their content portals to `body`.
- Updated dependencies [b356876]
- Updated dependencies [408d5a9]
- Updated dependencies [cef5a60]
  - @behivetech/atoms.button@0.5.0
  - @behivetech/atoms.modal@0.3.0

## 0.2.5

### Patch Changes

- @behivetech/atoms.modal@0.2.5

## 0.2.4

### Patch Changes

- 0c52e51: Each published package now says what it is and where its docs are: `description` from the README's first paragraph, and `homepage` plus a `Docs:` line in the README pointing at the package's page on the docs site, all applied at publish time from one source. Seven READMEs that still said "TODO" have a summary; `@behivetech/atoms.stat` and `@behivetech/cms.base-styles` have a README at all; the hand-written props tables are gone from the READMEs, since the Props tab on the site is generated from the interface.
- Updated dependencies [0c52e51]
  - @behivetech/atoms.button@0.4.4
  - @behivetech/atoms.modal@0.2.4

## 0.2.3

### Patch Changes

- c733fc5: Published to the public npm registry (registry.npmjs.org, access public, with provenance) instead of GitHub Packages. Install with no registry configuration: `pnpm add @behivetech/atoms.button`. The versions already on GitHub Packages stay there; nothing in the packages changed.
- Updated dependencies [c733fc5]
  - @behivetech/atoms.button@0.4.3
  - @behivetech/atoms.modal@0.2.3

## 0.2.2

### Patch Changes

- e3bf015: Live examples are `<name>.example.tsx` (was `<name>.composition.tsx`), following template 0.4.0 of the component registry: the published `files` list and the docs site's Examples tab use the new name. No component code changed.
- Updated dependencies [e3bf015]
  - @behivetech/atoms.button@0.4.2
  - @behivetech/atoms.modal@0.2.2

## 0.2.1

### Patch Changes

- 726a7ab: The component registry is now the bht-component-registry template, adopted into this repo: every package lives at `registry/behivetech/<category>/<name>` and builds with the template's shared env. Published output is the same code; the class-name helper is bundled into each package instead of being a runtime dependency on `@behivetech/get-class-name`, the tarball now ships `README.md`, the source, the compositions and a `docs.json` the docs site reads, and each package declares `license: MIT`.
- Updated dependencies [726a7ab]
  - @behivetech/atoms.button@0.4.1
  - @behivetech/atoms.modal@0.2.1

## 0.2.0

### Minor Changes

- a7bf591: Restyle to Material Design 3. Colors, type, shape, elevation and motion now come from `--md-sys-*` tokens, and each one falls back to the pre-MD3 `--color-*` name. Hardcoded brand colors and `filter: brightness()` are gone, so components follow the theme in both light and dark.

  **Interaction**

  - Hover, focus and press show a translucent layer of the content color.
  - Interactive controls get a `:focus-visible` ring.
  - Small controls get a 48px touch target without changing their drawn size.

  Props and component sizes are unchanged.

  **Visible changes**

  - Buttons are pill-shaped.
  - Text fields are outlined with a transparent fill.
  - FormField labels use body-small type.
  - Tooltips and toasts use the inverse surface.
  - Modal has no outline and 28px corners.
  - The hero headline is display-medium at regular weight.
  - Sidebar and NavItem no longer read cms-admin's `--admin-sidebar-*` variables.

  **Fixes:** these never matched and now work:

  - The NavItem active state.
  - Spinner sizes.
  - Button icon-only widths.
  - Table row dividers.

  **Specificity:** modifier styles now use `.BHT__X--mod.BHT__X` (0-2-0). A single-class `className` override of a modifier-controlled property needs matching specificity to win.

### Patch Changes

- Updated dependencies [a7bf591]
- Updated dependencies [a7bf591]
  - @behivetech/atoms.button@0.4.0
  - @behivetech/atoms.modal@0.2.0

## 0.1.5

### Patch Changes

- Updated dependencies [87efc37]
  - @behivetech/atoms.modal@0.1.5

## 0.1.4

### Patch Changes

- @behivetech/atoms.modal@0.1.4

## 0.1.3

### Patch Changes

- f8c57db: Generate TypeScript declarations once per build instead of once per format.

  `dist/index.d.cts` is no longer emitted. Nothing referenced it: each package's `exports["."].types` points at `dist/index.d.ts`, which is unchanged and still covers both the `import` and `require` conditions. There are no API, type, or runtime changes.

- Updated dependencies [f8c57db]
  - @behivetech/atoms.button@0.3.1
  - @behivetech/atoms.modal@0.1.3

## 0.1.2

### Patch Changes

- @behivetech/atoms.modal@0.1.2

## 0.1.1

### Patch Changes

- @behivetech/atoms.modal@0.1.1

## 0.1.0

### Minor Changes

- 08d7dd6: class names are namespaced with a BHT__ prefix, and sizing moves to rem

### Patch Changes

- Updated dependencies [08d7dd6]
  - @behivetech/atoms.button@0.3.0
  - @behivetech/atoms.modal@0.1.0

## 0.0.3

### Patch Changes

- Updated dependencies [d0111c4]
  - @behivetech/atoms.modal@0.0.3

## 0.0.2

### Patch Changes

- e634291: Fixed modal component and updates to others
- Updated dependencies [e634291]
  - @behivetech/atoms.modal@0.0.2

## 0.0.1

### Patch Changes

- 775262e: 55-58: File manager, theme editor, component catalog, site settings
- Updated dependencies [775262e]
  - @behivetech/atoms.modal@0.0.1
