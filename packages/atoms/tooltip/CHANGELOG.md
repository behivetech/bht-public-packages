# @behivetech/atoms.tooltip

## 1.1.5

### Patch Changes

- Updated dependencies [5787871]
  - @behivetech/blocks.core@0.4.1

## 1.1.4

### Patch Changes

- 91481e3: The native module of each component now records the token every color property reads, so a brand on React Native recolors it by name: where two tokens share a registry color (`outline-variant` and `surface-variant` in Dark, `surface-container-highest` and `surface-variant` in Light) each keeps its own color. Without a brand nothing renders differently.
- 5db1ccc: Import the generated structure-only web module of the block (`<name>.block.web`) instead of its definition, so a web bundle no longer carries every style value and token of the block, and ship that module in the package. The module leaves out what the web runtime never reads: a variant with nothing to say is `sm: {}`, and only a variant's child copy that carries an `a11y` is listed.
- 8fbdc30: Every registry component styles its own nodes through named block keys (pseudo-elements, hover, focus and pressed states, sibling position, the children of a row's state) instead of selector keys, with the same look in every state. NavItem gains `color` (`"default"` or `"primary"`) and `dense`, so SiteFooter draws its links with them and its own link block is gone. Table's body rows take a `bodyRow` class beside the `row` class they keep, so `BHT__Table__row` and a `styles.row` override still reach them. Page, Sidebar, SidebarLayout and Modal size to the dynamic viewport (`100dvh`) with no `100vh` fallback. Checkbox, Toggle and Select gain internal invalid variants (`invalidFilled`, `invalidChecked`, `invalidOpen`) and SelectItem gains an `icon` child so no rule reaches into another node. Gallery puts its image class on the element a custom `renderImage` returns (merged with the element's own `className`), and ImageCard's `media` slot gets its image class cloned onto it, so a wrapper element around the image styles its own image. Tooltip's wrapper around a disabled control is now `position: relative`, so an absolutely positioned descendant of the control takes the wrapper as its containing block, and a transparent `::after` cover (above the control) takes the pointer in place of `pointer-events: none` on the control.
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

## 1.1.3

### Patch Changes

- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0

## 1.1.2

### Patch Changes

- ee18600: Examples: the Card, DropdownMenu, Modal, Toast, Tooltip, useDataQuery, ConfirmDialog and EmptyState examples render the registry Button, with the variant a reader would expect, instead of a plain browser button.
- Updated dependencies [ee18600]
  - @behivetech/blocks.core@0.2.0

## 1.1.1

### Patch Changes

- 9a48cc5: The keyboard focus ring is drawn in the primary color instead of the secondary one, so it matches the theme's main accent (a tab's ring now matches its active indicator).
- Updated dependencies [6ebfcd3]
  - @behivetech/blocks.core@0.1.1

## 1.1.0

### Minor Changes

- 1af61bc: Visible changes:

  - **New tokens in `@behivetech/tokens`:** `--color-success-text` and `--color-warning-text` (Light `#006d3c` and `#914a00`, Dark `#64c58d` and `#f09f5b`, set per mode by `--status-success-text` and `--status-warning-text`), and the tokens `color.successText`, `color.warningText`, `color.successSurface` and `color.warningSurface` for blocks. `--color-success`, `--color-warning` and their `-surface` and `-inverse` tokens are unchanged. Each text token is at least 4.5:1 on every surface from `surface` through `surface-container-highest` and on the 15% tint over each.
  - **Badge `success` and `warning` text:** the text is now the `-text` token, so it reads on its 15% tint in both schemes: Light success `#48bb78` (2.05:1) becomes `#006d3c` (5.45:1 on the tint over `surface`, 4.53:1 over `surface-container-highest`), Light warning `#ed8936` (2.13:1) becomes `#914a00` (5.52:1 and 4.59:1); Dark moves from `#48bb78` and `#ed8936` to `#64c58d` and `#f09f5b` (at least 4.52:1 on the tint over every surface, where the old Dark values were 3.94:1 and 3.8:1 over `surface-container-highest`). Native Badge takes the same colors (it had the Light vivid hex). Badge text no longer reads `--color-success` or `--color-warning`, only `--color-success-text` and `--color-warning-text`, so an app that overrode `--color-success` or `--color-warning` to recolor Badge text must override the `-text` token instead (the tint still follows `--color-success-surface` and `--color-warning-surface`).
  - **Notice icon:** the `success` and `warning` icon takes the same text tokens in Light (5.27:1 and 5.38:1 on `surface-container-high`, up from about 1.8:1; Dark 6.78:1 and 6.71:1), the `info` icon is the `tertiary` role and the `error` icon the `error` role, each written on the icon itself, so an app that overrode `--notice-tone` or `--color-info` to recolor the icon no longer does (the stripe still follows them).
  - **Interactive Card body:** the tile has a minimum size of 2.75rem (44 dp) by 2.75rem on the web and on native, so it is never a smaller press target than WCAG 2.2 asks; a tile already larger does not change.
  - **Notice dismiss, native:** a focused dismiss control dims to 0.6 opacity like a pressed one, for a hardware keyboard.
  - **Tooltip on a disabled control:** the focusable wrapper `span` now has `role="group"`, so a screen reader announces it as the container of the control it explains. This is a new DOM attribute.

  The blocks of Card and Notice now also declare `role: "button"` on the interactive body and the dismiss control; native already passed that role from the component, so nothing changes there. The compiled CSS of Card, Badge and Notice changes only as described above.

- 1af61bc: Drawer, DropdownMenu, Link, Modal, NavItem, Select, Tabs, Toast, Toggle and Tooltip are block components, for the web: one definition (`<name>.block.ts`) writes the CSS, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. Link, Drawer, Modal, NavItem, Tabs (and its TabList, Tab and TabPanel), Toggle and Tooltip take the `styles` override; Select's reaches the trigger and its chevron, and Toast's the viewport. DropdownMenu takes none. The `./styles.css` export and the public props do not change, and a disabled, checked or invalid control adds the matching `aria-*` attribute. Select's options keep the `aria-selected` Radix sets. Modal and Drawer still ship Card's styles in their own `styles.css`. The one class name that changes is the Tooltip's wrapper for a disabled trigger: `BHT__Tooltip__disabledTrigger` is now `BHT__Tooltip__disabled-trigger`. Link and the Radix components get their React Native renderers in later changes of this release.
- 1af61bc: Modal, Drawer, DropdownMenu, Select, Tabs, Toast, Toggle and Tooltip have a React Native renderer under the `react-native` export condition, built from the same blocks. Radix is web-only, so each native renderer uses React Native's own primitives and keeps the web's props where they make sense (`style` takes the place of `className`; each README lists what is web-only). Modal, Drawer, DropdownMenu and Select draw in React Native's `Modal`, so the Android back button and a tap on the backdrop dismiss them and a screen reader stays inside; Select opens as a sheet along the bottom edge, and DropdownMenu against its trigger. Modal and Drawer fade in unless the device asks for reduced motion, through the new `useReducedMotion()` of `@behivetech/blocks.core/native` (true until the device has answered, so the first modal an app opens is not animated, then kept for the life of the app); a dialog is named by the `accessibilityLabel` it is given, and the READMEs say where to pass safe-area insets. Tabs are `tablist`, `tab` and `tabpanel` with their selected state, Toggle is a `switch`, Toast announces itself (an alert for an error or a warning, and an announcement for iOS) and its `showToast` works without a `window`, and Tooltip shows on a long press of its trigger. On the web, the Select trigger and the DropdownMenu item leave their role to Radix as before, a Select item and a Select trigger show a focus ring on keyboard focus (the blocks' accessibility check asks for one), and the Select trigger's focus ring is no longer replaced by `outline: none`; the blocks now declare roles that Radix gives the same elements, and the web markup is otherwise unchanged.

### Patch Changes

- 159ee29: American spelling in READMEs, prop docs and comments (color, behavior, center). No change in behavior.
- ae2703d: React Native: an overlay layer for toasts and tooltips, and the safe area read automatically.

  **`@behivetech/blocks.core/native` exports `OverlayHost`, `OverlayPortal`, `OverlayWindow` and `useSafeArea`** (with the types `OverlayHostProps`, `OverlayPortalProps`, `OverlayWindowProps`, `OverlayAnchor`, `OverlayRect`, `OverlaySide`, `SafeArea` and `SafeAreaInsets`). An app mounts one `OverlayHost` around itself; it adds no view around the app, and its layer exists only while something is shown in it. `OverlayPortal` draws its children in the host on top, filling the layer (inside the safe area with `safeArea`) or beside an `anchor` measured in the window, never wider than the room to the edge of the layer; the host renders them, so they read the React contexts above the host (the forced color scheme is carried over). `OverlayWindow` is React Native's `Modal` for a renderer that opens a window: with an `<OverlayHost />` inside the window, what is shown while it is open is drawn over it. `useSafeArea()` returns the device's insets and the same insets as a `padding` and a `margin` style (only the edges that have one). It reads the `SafeAreaProvider` of `react-native-safe-area-context`, a new **optional** peer dependency of `@behivetech/blocks.core`: without the library or its provider every inset is 0 and nothing throws.

  **Toast** is drawn in the overlay layer of the window on top, so one shown while a Modal, a Drawer, a DropdownMenu or a Select is open is on screen, and one that is up when a window opens or closes moves with it and keeps its time (iOS is told about it once; Android's live region can speak the row again when it is drawn in the other window). It sits inside the safe area, above the home indicator. Mount it anywhere inside the app's `OverlayHost`; without a host it is drawn over the view that holds it, as before.

  **Tooltip** is drawn in the overlay layer, against the trigger: no ancestor clips it and no sibling paints over it. Above and below, it is level with the trigger's start edge, or with its end edge when that leaves it more room (a control in the far corner of the screen), and a long label takes the room to the edge of the screen before it wraps, in a right-to-left app too; it does not move to another side when the one asked for has no room. The trigger is rendered as it is, with no wrapper, so its layout is its own; it is given `onLongPress`, the responder handlers that time the hold for an element that takes none, and a `ref`, and its own handlers and `ref` still run. A disabled trigger is still wrapped in its group. An app that mounts no `OverlayHost` shows no tooltip (development says so); the hint and the announcement still reach a screen reader.

  **Modal, Drawer, DropdownMenu and Select** open an `OverlayWindow` with a host of their own (a Drawer only with a backdrop), and keep clear of the notch, the status bar and the home indicator: the insets are the padding of the whole-screen layer of a Modal (so a fullscreen modal's surface runs under the status bar and its top bar starts below it), the padding of a Drawer's panel on the edges it touches (the panel runs under the status bar, its title and close button sit below it), and the margin of a Select's sheet; a DropdownMenu, anchored to its trigger, is placed inside them. An edge's own padding or margin passed in `style` (`sheetStyle` for Select; the panel's in `styles` for a Drawer) still wins: `paddingTop` or `marginBottom`, not the shorthand, which React Native ranks below an edge's own property. A Drawer without a backdrop takes the same insets, so where its parent is already inside the safe area, override those edges. The Gallery's lightbox, a fullscreen Modal, keeps clear the same way. No prop changed.

  **`childProps` on native takes `baseStyle`**: lengths the renderer works out on the device (an inset, a measured width), as numbers, placed before the child's own styles, so the block's and an override's declarations win over it.

  **Gallery's native lightbox pages with a swipe**: the images sit in a horizontal pager (a paging `FlatList`) that opens on the pressed image; a swipe pages to the next or the previous image and the counter, the caption and Previous and Next follow. The buttons scroll the pager, without animating while the device asks for reduced motion, and a screen reader reads only the page showing.

  The web renderers and their CSS are unchanged.

- ae2703d: Fixes from the phone pass and from the reviews of the native overlay layer and the debt sweep.

  - **SidebarLayout stacks on a phone.** Below `sm` (40rem; 640 dp on native) the sidebar runs the full width above the topbar and the content, on the web (one grid column, the areas `sidebar`, `topbar` and `content`) and on native. **Sidebar** is as tall as its content there and does not stick, so it stacks above the page instead of filling the screen.
  - **DropdownMenu on native is anchored to its trigger**, as on the web: it is measured, then placed below the trigger, or above it when it does not fit below and there is more room above, lined up with the trigger's start edge, center or end edge (`align`, which follows a right-to-left layout), and kept 8 dp inside the safe area. It is never taller than the room it has, so the rows scroll. Select stays a sheet along the bottom edge.
  - **Badge, Button, Spinner and Price on native** are as wide as their content in a column (`alignSelf: "flex-start"`), as their inline element is on the web, where React Native stretched them to the column's width. `alignSelf` wins over the parent's `alignItems`: in a column that centers its items, and in a row that centers them (where it is the vertical position, so next to a taller sibling the atom sits at the top), center the atom with `style={{ alignSelf: "center" }}`. PageState centers its loading spinner again.
  - **Button on native** draws the web's state layer while it is pressed: a layer in the label's color over the whole rounded button, in place of dimming it, which on a ghost or secondary button showed only on the label.
  - **Spinner on native**: sm and md draw at their ring's size (16 and 24 dp, the platform's small indicator scaled), so md sits between sm and lg on iOS too.
  - **PrintDocument on native**: a cover given as text is the document's title, a heading larger than the contents heading.
  - **SiteFooter on native**: the text of each link lines up under its group's heading, as on the web.
  - **Icons on native** (`icons.base`): `color` tints the glyph. The block's own color no longer reaches the group around the shapes, where it won over the prop.
  - **Select** warns in development when no accessible name reaches the control (an `accessibilityLabel` on native; an `aria-label`, an `aria-labelledby` or a `<label>` on the web): its `combobox` role needs one, which the types cannot ask for.
  - **Gallery on native**: the lightbox keeps the image showing in view when the phone turns (it scrolls once the pages have their new width), and follows a drag let go on a page with no momentum left.
  - **The native overlay layer** takes content into a host only while the host's window is shown, so a toast shown as a Select or a DropdownMenu closes (iOS keeps a closing window's content until its animation ends) is drawn on the screen below.
  - **`@behivetech/blocks.core`** exports `warnUnnamed(blockName, candidates)`, the development warning of a renderer that passes `named: true`, `BREAKPOINT_QUERIES`, the query of each breakpoint name, and `assignRef(ref, node)`, which hands an element to a ref of either kind and returns the cleanup a callback ref returned; `CONTAINER_PRELUDE` gives way to `containerPrelude`, which also reads a breakpoint's name. `childProps`' `baseStyle` takes numbers only.
  - **`@behivetech/blocks.builder`**: a `@container` block names a breakpoint in place of its condition (`"@container site-header lg"` is `@container site-header (min-width: 64rem)`). SiteHeader writes its wide width once this way, and its CSS is unchanged.
  - **Toast on native**: its documentation says a screen reader reaches a toast inside an open dialog, which it does.
  - **Select, and Tooltip on native**, run the cleanup a `ref` callback returns (React 19) when the trigger detaches, and call that ref with `null` only when it returned none; the cleanup was dropped before.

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

## 0.2.6

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
  - @behivetech/get-class-name@0.1.0

## 0.2.5

### Patch Changes

- b12f0c9: Dependency updates: Radix UI (checkbox 1.4, dialog 1.3, dropdown-menu 2.2, select 2.4, slot 1.5, switch 1.4, toast 1.3, tooltip 1.4), react-hook-form 7.91, TipTap 3.33 and TanStack Query 5.107. No API changes. TipTap 3.33 brings prosemirror-view 1.42.6 or later, which fixes a paste XSS (GHSA-c8x8-7fp4-3x9w). In the rich-text editor, Tab at the start of a paragraph right after a list now moves that paragraph into the list (TipTap's list keymap, from 3.30) instead of moving focus out of the editor.

## 0.2.4

### Patch Changes

- 0c52e51: Each published package now says what it is and where its docs are: `description` from the README's first paragraph, and `homepage` plus a `Docs:` line in the README pointing at the package's page on the docs site, all applied at publish time from one source. Seven READMEs that still said "TODO" have a summary; `@behivetech/atoms.stat` and `@behivetech/cms.base-styles` have a README at all; the hand-written props tables are gone from the READMEs, since the Props tab on the site is generated from the interface.

## 0.2.3

### Patch Changes

- c733fc5: Published to the public npm registry (registry.npmjs.org, access public, with provenance) instead of GitHub Packages. Install with no registry configuration: `pnpm add @behivetech/atoms.button`. The versions already on GitHub Packages stay there; nothing in the packages changed.

## 0.2.2

### Patch Changes

- e3bf015: Live examples are `<name>.example.tsx` (was `<name>.composition.tsx`), following template 0.4.0 of the component registry: the published `files` list and the docs site's Examples tab use the new name. No component code changed.

## 0.2.1

### Patch Changes

- 726a7ab: The component registry is now the bht-component-registry template, adopted into this repo: every package lives at `registry/behivetech/<category>/<name>` and builds with the template's shared env. Published output is the same code; the class-name helper is bundled into each package instead of being a runtime dependency on `@behivetech/get-class-name`, the tarball now ships `README.md`, the source, the compositions and a `docs.json` the docs site reads, and each package declares `license: MIT`.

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

## 0.1.1

### Patch Changes

- f8c57db: Generate TypeScript declarations once per build instead of once per format.

  `dist/index.d.cts` is no longer emitted. Nothing referenced it: each package's `exports["."].types` points at `dist/index.d.ts`, which is unchanged and still covers both the `import` and `require` conditions. There are no API, type, or runtime changes.

## 0.1.0

### Minor Changes

- 6845841: publish atoms.tooltip

  The package shipped in the class-prefix merge without a changeset, so changesets
  never versioned it and it has been sitting unreleased at 0.0.0. camp-layout-tool
  consumes these from the GitHub registry, so the tooltip has not been reachable
  by that app.

  Names a control on hover and keyboard focus, for icon-only toolbars where the
  tooltip is the only thing naming each control. Unlike a bare Radix tooltip it
  works on a disabled trigger — a disabled element fires no pointer events, so the
  control gets a focusable wrapper that carries the listeners, keeping the
  explanation reachable by keyboard and screen reader at the moment it matters
  most.
