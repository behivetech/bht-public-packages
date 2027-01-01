# @behivetech/atoms.nav-item

## 1.3.1

### Patch Changes

- 41e3368: A click near two close controls reaches the right one: the invisible click area of the Button, Select, Toggle, NavItem and Toast actions is exactly the control's own size with a mouse, so it no longer reaches over a neighbor, and stays 48px on a touch screen (`pointer: coarse`). A dense NavItem is 48px high on touch. The site header's menu, the module menu, the settings and admin local navs and the guidebook's switch rows give each control 48px of room on touch.
- Updated dependencies [5787871]
  - @behivetech/blocks.core@0.4.1

## 1.3.0

### Minor Changes

- 8fbdc30: Every registry component styles its own nodes through named block keys (pseudo-elements, hover, focus and pressed states, sibling position, the children of a row's state) instead of selector keys, with the same look in every state. NavItem gains `color` (`"default"` or `"primary"`) and `dense`, so SiteFooter draws its links with them and its own link block is gone. Table's body rows take a `bodyRow` class beside the `row` class they keep, so `BHT__Table__row` and a `styles.row` override still reach them. Page, Sidebar, SidebarLayout and Modal size to the dynamic viewport (`100dvh`) with no `100vh` fallback. Checkbox, Toggle and Select gain internal invalid variants (`invalidFilled`, `invalidChecked`, `invalidOpen`) and SelectItem gains an `icon` child so no rule reaches into another node. Gallery puts its image class on the element a custom `renderImage` returns (merged with the element's own `className`), and ImageCard's `media` slot gets its image class cloned onto it, so a wrapper element around the image styles its own image. Tooltip's wrapper around a disabled control is now `position: relative`, so an absolutely positioned descendant of the control takes the wrapper as its containing block, and a transparent `::after` cover (above the control) takes the pointer in place of `pointer-events: none` on the control.

### Patch Changes

- 91481e3: The native module of each component now records the token every color property reads, so a brand on React Native recolors it by name: where two tokens share a registry color (`outline-variant` and `surface-variant` in Dark, `surface-container-highest` and `surface-variant` in Light) each keeps its own color. Without a brand nothing renders differently.
- 5db1ccc: Import the generated structure-only web module of the block (`<name>.block.web`) instead of its definition, so a web bundle no longer carries every style value and token of the block, and ship that module in the package. The module leaves out what the web runtime never reads: a variant with nothing to say is `sm: {}`, and only a variant's child copy that carries an `a11y` is listed.
- 22beeb9: Every disabled `NavItem` (an `<a>`, or a child given through `asChild`) now stops the click's propagation as well as cancelling it, so neither the child's own `onClick` nor any ancestor's runs. The current item also shows an outline in forced-colors mode, where the ring's box-shadow is removed; light and dark look as before.
- Updated dependencies [c2f4f83]
- Updated dependencies [c7ce710]
- Updated dependencies [91481e3]
- Updated dependencies [07f1968]
- Updated dependencies [fb5b297]
- Updated dependencies [cebab1e]
- Updated dependencies [8125b46]
- Updated dependencies [0d69bf5]
- Updated dependencies [5db1ccc]
- Updated dependencies [e912be3]
  - @behivetech/blocks.core@0.4.0

## 1.2.1

### Patch Changes

- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0

## 1.2.0

### Minor Changes

- 06058bf: NavItem takes `disabled` on the web, as it already did on native: the item is dimmed, announced as disabled (`aria-disabled`), leaves the tab order and takes no pointer, so no click, middle click or drag reaches it, and a click that still arrives (Enter on an item a script focused) is cancelled before the element's own handler runs. An `<a>` loses its `href`; a router link given through `asChild` keeps its own `href` in the markup, since the child's props win. Before, a disabled item on the web looked and acted exactly like an inactive one.

### Patch Changes

- 06058bf: The current NavItem (and so the current link of SiteHeader and SiteFooter) draws a 2 px ring in the primary color around its pill on the web (React Native keeps the pill alone for now). The pill alone is 1.3:1 against the white light surface, below the 3:1 a state indicator needs; the ring is 6.5:1 on light and about 10:1 on dark. The text pair (7.2:1) is unchanged.

## 1.1.2

### Patch Changes

- ee18600: Button, NavItem and Notice on React Native: an icon takes the color of the text around it (an icon-only button's label color, the item's text color, the notice's tone), as it does on the web. It was drawn in the default text color, which was hard to read on a filled button. An icon that sets its own `color` keeps it.
- ee18600: NavItem on React Native: a `disabled` item is dimmed and announced as disabled.
- Updated dependencies [ee18600]
  - @behivetech/blocks.core@0.2.0

## 1.1.1

### Patch Changes

- 9a48cc5: The keyboard focus ring is drawn in the primary color instead of the secondary one, so it matches the theme's main accent (a tab's ring now matches its active indicator).
- Updated dependencies [6ebfcd3]
  - @behivetech/blocks.core@0.1.1

## 1.1.0

### Minor Changes

- 1af61bc: Drawer, DropdownMenu, Link, Modal, NavItem, Select, Tabs, Toast, Toggle and Tooltip are block components, for the web: one definition (`<name>.block.ts`) writes the CSS, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. Link, Drawer, Modal, NavItem, Tabs (and its TabList, Tab and TabPanel), Toggle and Tooltip take the `styles` override; Select's reaches the trigger and its chevron, and Toast's the viewport. DropdownMenu takes none. The `./styles.css` export and the public props do not change, and a disabled, checked or invalid control adds the matching `aria-*` attribute. Select's options keep the `aria-selected` Radix sets. Modal and Drawer still ship Card's styles in their own `styles.css`. The one class name that changes is the Tooltip's wrapper for a disabled trigger: `BHT__Tooltip__disabledTrigger` is now `BHT__Tooltip__disabled-trigger`. Link and the Radix components get their React Native renderers in later changes of this release.
- 1af61bc: NavItem, HeroBanner, Gallery, SiteHeader, SiteFooter, Page, SidebarLayout and PrintDocument also have a React Native renderer under the `react-native` export condition, composing the native Link, Button, Modal, Drawer, Spinner and icons where the web does. On native, HeroBanner draws its image under a scrim and its call-to-actions are `Link`s (`onCtaPress` handles a relative `href`); Gallery is a wrapping grid of square thumbnails with a lightbox in a fullscreen `Modal` (no swipe or masonry); SiteHeader and SiteFooter take `onLinkPress` in place of `linkComponent`, and the header's links sit in a `Drawer` below 1024 dp; Page is a screen-filling `View` with no `title` or `description`; SidebarLayout is a row of the sidebar and a scrolling main column; PrintDocument is a scrollable view whose contents entries scroll to their sections, with the paper-only parts left out; NavItem is a link `Pressable` with no `href` or `asChild`. On the web, the SidebarLayout content area names its background color before the `background` that replaces it, so the computed style is unchanged. A new `on-scrim` color token (`--md-sys-color-on-scrim`, white in both schemes) is the text color over an image under a scrim; HeroBanner uses it on the web and on native, and on native now draws its surface color and scrim with no image and aligns its text itself.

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
- Updated dependencies [ae2703d]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [ae2703d]
  - @behivetech/blocks.core@0.1.0

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Patch Changes

- Updated dependencies [ece1035]
  - @behivetech/get-class-name@1.0.0

## 0.5.2

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
  - @behivetech/get-class-name@0.1.0

## 0.5.1

### Patch Changes

- b12f0c9: Dependency updates: Radix UI (checkbox 1.4, dialog 1.3, dropdown-menu 2.2, select 2.4, slot 1.5, switch 1.4, toast 1.3, tooltip 1.4), react-hook-form 7.91, TipTap 3.33 and TanStack Query 5.107. No API changes. TipTap 3.33 brings prosemirror-view 1.42.6 or later, which fixes a paste XSS (GHSA-c8x8-7fp4-3x9w). In the rich-text editor, Tab at the start of a paragraph right after a list now moves that paragraph into the list (TipTap's list keymap, from 3.30) instead of moving focus out of the editor.

## 0.5.0

### Minor Changes

- ee25c3c: Add an `asChild` prop (Radix `Slot`, as `Button` has) so a router link such as Next's `Link` can render the item. `active` now also sets `aria-current="page"` (a caller's own `aria-current` wins), and the active pill comes from the `--active` modifier only; any passed `aria-current` other than `false` also turns the modifier on, so the attribute and the modifier never disagree. Adds `@radix-ui/react-slot` as a peer dependency.

## 0.4.4

### Patch Changes

- 0c52e51: Each published package now says what it is and where its docs are: `description` from the README's first paragraph, and `homepage` plus a `Docs:` line in the README pointing at the package's page on the docs site, all applied at publish time from one source. Seven READMEs that still said "TODO" have a summary; `@behivetech/atoms.stat` and `@behivetech/cms.base-styles` have a README at all; the hand-written props tables are gone from the READMEs, since the Props tab on the site is generated from the interface.

## 0.4.3

### Patch Changes

- c733fc5: Published to the public npm registry (registry.npmjs.org, access public, with provenance) instead of GitHub Packages. Install with no registry configuration: `pnpm add @behivetech/atoms.button`. The versions already on GitHub Packages stay there; nothing in the packages changed.

## 0.4.2

### Patch Changes

- e3bf015: Live examples are `<name>.example.tsx` (was `<name>.composition.tsx`), following template 0.4.0 of the component registry: the published `files` list and the docs site's Examples tab use the new name. No component code changed.

## 0.4.1

### Patch Changes

- dcbb801: README code samples are complete, runnable examples: each declares the state, data or handler it uses, so the registry site renders them live and they copy-paste as working code. No component code changed.
- 726a7ab: The component registry is now the bht-component-registry template, adopted into this repo: every package lives at `registry/behivetech/<category>/<name>` and builds with the template's shared env. Published output is the same code; the class-name helper is bundled into each package instead of being a runtime dependency on `@behivetech/get-class-name`, the tarball now ships `README.md`, the source, the compositions and a `docs.json` the docs site reads, and each package declares `license: MIT`.

## 0.4.0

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

## 0.3.1

### Patch Changes

- f8c57db: Generate TypeScript declarations once per build instead of once per format.

  `dist/index.d.cts` is no longer emitted. Nothing referenced it: each package's `exports["."].types` points at `dist/index.d.ts`, which is unchanged and still covers both the `import` and `require` conditions. There are no API, type, or runtime changes.

## 0.3.0

### Minor Changes

- 08d7dd6: class names are namespaced with a BHT__ prefix, and sizing moves to rem

## 0.2.0

### Minor Changes

- 210f9a4: 36: Move editor, registry, and renderer into cms-admin

### Patch Changes

- cbe4e02: 36: MCP server, agents and other various fix
- Updated dependencies [cbe4e02]
  - @behivetech/get-class-name@0.0.6

## 0.1.0

### Minor Changes

- 4f8f5a7: Adding cms admin dashboard
