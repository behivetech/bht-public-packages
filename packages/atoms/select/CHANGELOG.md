# @behivetech/atoms.select

## 1.1.5

### Patch Changes

- 41e3368: A click near two close controls reaches the right one: the invisible click area of the Button, Select, Toggle, NavItem and Toast actions is exactly the control's own size with a mouse, so it no longer reaches over a neighbor, and stays 48px on a touch screen (`pointer: coarse`). A dense NavItem is 48px high on touch. The site header's menu, the module menu, the settings and admin local navs and the guidebook's switch rows give each control 48px of room on touch.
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

- 1af61bc: Modal, Drawer, DropdownMenu, Select, Tabs, Toast, Toggle and Tooltip have a React Native renderer under the `react-native` export condition, built from the same blocks. Radix is web-only, so each native renderer uses React Native's own primitives and keeps the web's props where they make sense (`style` takes the place of `className`; each README lists what is web-only). Modal, Drawer, DropdownMenu and Select draw in React Native's `Modal`, so the Android back button and a tap on the backdrop dismiss them and a screen reader stays inside; Select opens as a sheet along the bottom edge, and DropdownMenu against its trigger. Modal and Drawer fade in unless the device asks for reduced motion, through the new `useReducedMotion()` of `@behivetech/blocks.core/native` (true until the device has answered, so the first modal an app opens is not animated, then kept for the life of the app); a dialog is named by the `accessibilityLabel` it is given, and the READMEs say where to pass safe-area insets. Tabs are `tablist`, `tab` and `tabpanel` with their selected state, Toggle is a `switch`, Toast announces itself (an alert for an error or a warning, and an announcement for iOS) and its `showToast` works without a `window`, and Tooltip shows on a long press of its trigger. On the web, the Select trigger and the DropdownMenu item leave their role to Radix as before, a Select item and a Select trigger show a focus ring on keyboard focus (the blocks' accessibility check asks for one), and the Select trigger's focus ring is no longer replaced by `outline: none`; the blocks now declare roles that Radix gives the same elements, and the web markup is otherwise unchanged.
- 407fc4b: `Select` options gain an optional `swatch`: a small graphic shown before the label in the popup and, once chosen, in the trigger, for example the colors of a theme. It is decorative and hidden from assistive technology. Options without a swatch look and behave as before.

### Patch Changes

- ae2703d: Blocks: a role that needs an accessible name can be declared in the block when the element gets its name where it is rendered. The runtime `a11y` of `useBlock` and `childProps` takes `named: true` beside `label` and `labelledBy`: it is the renderer's word that the library that renders the element (Radix names a tab panel by its tab), a `<label for>`, or a prop of the consumer that the renderer spreads (`aria-label`, `accessibilityLabel`) names it. It satisfies the name a role of `LABEL_ROLES` requires, is refused in a definition, and writes nothing on either platform. `@behivetech/blocks.core` exports `A11Y_NAMED_KEY` and the type `A11yName`.

  **TabPanel** declares `tabpanel` in its block (the `a11y/role-missing` build warning for `BHT__TabPanel` is gone). The web markup is unchanged: Radix writes the same role and names the panel by its tab. On React Native the panel is now named by its tab too: each `Tab` has a `nativeID` and its panel refers to it with `accessibilityLabelledBy`, which Android reads; on iOS pass the panel an `accessibilityLabel`. A `nativeID` of your own on a `Tab` wins, and its panel then needs an `accessibilityLabel` on Android too.

  **Select** declares `combobox` in its block, in place of the stand-in `button` that the native renderer overwrote. The web markup is unchanged (Radix writes the same role), and so are the native role and name.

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

- 06cf341: Ship a `"use client"` directive at the top of `dist/index.js` and `dist/index.cjs`, so a Next app imports this interactive component directly instead of through its own client re-export file. The rich text editor marks only its `index` entry; the `rich-text` entry stays server-safe. Nothing changes for an app that already re-exports it from a client file.
- af02f79: Stylesheets follow one modifier shape: the root's own properties under a modifier sit in `&.Root { … }` and the children it changes in `.Root { &__child { … } }`. Nothing looks different. A minor release for the packages below because of one thing to know when you override these components: the modifiers below now match with two classes instead of one, so a single class passed through `className` no longer overrides the property they set. Use the component's prop for it.

  - `icons.base`: `size` (`width`, `height`)
  - `atoms.price`: `size` (the type scale)
  - `molecules.image-card`: `aspectRatio` on the media (`aspect-ratio`), and the linked card's hover glow
  - `atoms.modal`: `size="fullscreen"`
  - `atoms.tabs`: the selected tab's `color` and indicator
  - `molecules.rich-text-editor`: the invalid border
  - `organisms.gallery`: the column count per breakpoint (`--cols`) and each tile's row span

  `atoms.select` goes the other way for one rule: the open chevron's rotation now matches with two classes instead of three. `atoms.dropdown-menu` and `atoms.toggle` compile to the same rules as before.

- Updated dependencies [ece1035]
  - @behivetech/get-class-name@1.0.0

## 0.6.2

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
  - @behivetech/get-class-name@0.1.0

## 0.6.1

### Patch Changes

- b12f0c9: Dependency updates: Radix UI (checkbox 1.4, dialog 1.3, dropdown-menu 2.2, select 2.4, slot 1.5, switch 1.4, toast 1.3, tooltip 1.4), react-hook-form 7.91, TipTap 3.33 and TanStack Query 5.107. No API changes. TipTap 3.33 brings prosemirror-view 1.42.6 or later, which fixes a paste XSS (GHSA-c8x8-7fp4-3x9w). In the rich-text editor, Tab at the start of a paragraph right after a list now moves that paragraph into the list (TipTap's list keymap, from 3.30) instead of moving focus out of the editor.

## 0.6.0

### Minor Changes

- 9394e03: Style Radix runtime state (open, closed, highlighted) through BEM modifiers built by `getClassName` instead of `data-*` selectors; the look is unchanged (#223). The popup is now its own block: `BHT__Select__content` and `BHT__Select__viewport` are renamed `BHT__SelectContent` (with `--open` / `--closed`) and `BHT__SelectContent__viewport`.

## 0.5.0

### Minor Changes

- 280ec88: Add an `invalid` prop and style `invalid`, `disabled` and option `disabled` through `--invalid` / `--disabled` modifiers. Options are now rendered by an internal `SelectItem` block (`BHT__SelectItem`), so the item classes moved from `BHT__Select__item*` to `BHT__SelectItem`.

  The select now tracks its own value and open state: a `--placeholder` modifier (no value) and an `--open` modifier on the trigger replace `data-placeholder` and the trigger's `data-state="open"`, and the internal `SelectItem` takes a `selected` prop for a `--selected` modifier in place of `data-state="checked"`. Controlled `value` wins, otherwise `defaultValue` is kept current through `onValueChange`, which is still forwarded.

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

## 0.3.2

### Patch Changes

- f8c57db: Generate TypeScript declarations once per build instead of once per format.

  `dist/index.d.cts` is no longer emitted. Nothing referenced it: each package's `exports["."].types` points at `dist/index.d.ts`, which is unchanged and still covers both the `import` and `require` conditions. There are no API, type, or runtime changes.

## 0.3.1

### Patch Changes

- 0e22d45: Adding react hoook form with form item managed and a couple oof fixes

## 0.3.0

### Minor Changes

- 08d7dd6: class names are namespaced with a BHT__ prefix, and sizing moves to rem

## 0.2.1

### Patch Changes

- d0111c4: transient layers (dropdown, toast, tooltip) now stack above surfaces

  --z-dropdown moves 100 to 450 so Select and DropdownMenu popups render above
  Modal (400) and sticky headers (200). Every overlay atom portals its content to
  document.body, so a popup is a sibling of the modal that spawned it rather than
  a descendant, and raw z-index is the only thing ordering them. Inline fallbacks
  are corrected too, for consumers importing an atom's CSS without base-styles'
  tokens.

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

## 0.0.7

### Patch Changes

- 58c6730: Fixes for package styling not getting included

## 0.0.6

### Patch Changes

- 0a62691: Updated all styling and added base vars for cms and components

## 0.0.5

### Patch Changes

- 23ecde9: Fixes for CI issues and build issue with atro
- 075ca3e: Fixing tests for select
- Updated dependencies [23ecde9]
  - @behivetech/get-class-name@0.0.5

## 0.0.4

### Patch Changes

- 2c5f4bd: Fix import export issues on packages
- Updated dependencies [2c5f4bd]
  - @behivetech/get-class-name@0.0.4

## 0.0.3

### Patch Changes

- 704ad1d: Updates to all versioning on the packages to all local packages
- Updated dependencies [704ad1d]
  - @behivetech/get-class-name@0.0.3

## 0.0.2

### Patch Changes

- 5e2a114: Initial push of all packages
- Updated dependencies [5e2a114]
  - @behivetech/get-class-name@0.0.2
