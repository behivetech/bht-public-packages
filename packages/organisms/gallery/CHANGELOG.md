# @behivetech/organisms.gallery

## 2.0.7

### Patch Changes

- @behivetech/atoms.modal@1.1.7

## 2.0.6

### Patch Changes

- Updated dependencies [41e3368]
- Updated dependencies [5787871]
  - @behivetech/atoms.button@1.2.1
  - @behivetech/blocks.core@0.4.1
  - @behivetech/atoms.modal@1.1.6
  - @behivetech/atoms.spinner@1.1.5
  - @behivetech/icons.base@1.1.5
  - @behivetech/hooks.use-image-status@1.0.2
  - @behivetech/icons.arrow-left@1.1.1
  - @behivetech/icons.arrow-right@1.1.1
  - @behivetech/icons.image@1.1.1

## 2.0.5

### Patch Changes

- 91481e3: The native module of each component now records the token every color property reads, so a brand on React Native recolors it by name: where two tokens share a registry color (`outline-variant` and `surface-variant` in Dark, `surface-container-highest` and `surface-variant` in Light) each keeps its own color. Without a brand nothing renders differently.
- 5db1ccc: Import the generated structure-only web module of the block (`<name>.block.web`) instead of its definition, so a web bundle no longer carries every style value and token of the block, and ship that module in the package. The module leaves out what the web runtime never reads: a variant with nothing to say is `sm: {}`, and only a variant's child copy that carries an `a11y` is listed.
- 6a8560e: The lightbox's mouse drag no longer sticks to the pointer: a mouse release the image never received (let go outside the frame or the window) is taken from the next move with no button held, so the drag ends and steps as a release there would, in both directions; a lost pointer capture ends the drag, and no native drag of the picture or of selected text starts on the image.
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
- Updated dependencies [91481e3]
- Updated dependencies [5db1ccc]
- Updated dependencies [2db7460]
- Updated dependencies [d895db1]
- Updated dependencies [e912be3]
- Updated dependencies [8fbdc30]
  - @behivetech/blocks.core@0.4.0
  - @behivetech/atoms.button@1.2.0
  - @behivetech/atoms.modal@1.1.5
  - @behivetech/atoms.spinner@1.1.4
  - @behivetech/icons.base@1.1.4
  - @behivetech/hooks.use-image-status@1.0.2
  - @behivetech/icons.arrow-left@1.1.1
  - @behivetech/icons.arrow-right@1.1.1
  - @behivetech/icons.image@1.1.1

## 2.0.4

### Patch Changes

- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0
  - @behivetech/atoms.button@1.1.3
  - @behivetech/atoms.modal@1.1.4
  - @behivetech/atoms.spinner@1.1.3
  - @behivetech/icons.base@1.1.3

## 2.0.3

### Patch Changes

- Updated dependencies [06058bf]
  - @behivetech/atoms.modal@1.1.3
  - @behivetech/atoms.button@1.1.2
  - @behivetech/atoms.spinner@1.1.2
  - @behivetech/icons.base@1.1.2

## 2.0.2

### Patch Changes

- ee18600: Gallery: the label of an image that failed to load has room at the edges of its tile, on the web and on React Native. On React Native it wraps inside the tile and ends in an ellipsis past two lines.
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
  - @behivetech/atoms.modal@1.1.2
  - @behivetech/blocks.core@0.2.0
  - @behivetech/atoms.button@1.1.2
  - @behivetech/atoms.spinner@1.1.2
  - @behivetech/icons.base@1.1.2

## 2.0.1

### Patch Changes

- ebbb7ea: Package metadata and the Button docs no longer point at one site's design file or quote its contrast numbers: the `registry.design` links are removed from ten packages, and the Button README and prop docs describe the label-color hook in general terms.
- 9a48cc5: The keyboard focus ring is drawn in the primary color instead of the secondary one, so it matches the theme's main accent (a tab's ring now matches its active indicator).
- 6ebfcd3: Republished through npm trusted publishing; no code change.
- Updated dependencies [ebbb7ea]
- Updated dependencies [9a48cc5]
- Updated dependencies [6ebfcd3]
  - @behivetech/atoms.button@1.1.1
  - @behivetech/blocks.core@0.1.1
  - @behivetech/hooks.use-image-status@1.0.2
  - @behivetech/icons.arrow-left@1.1.1
  - @behivetech/icons.arrow-right@1.1.1
  - @behivetech/icons.base@1.1.1
  - @behivetech/icons.image@1.1.1
  - @behivetech/atoms.modal@1.1.1
  - @behivetech/atoms.spinner@1.1.1

## 2.0.0

### Major Changes

- ae2703d: Gallery: the column count per breakpoint and each tile's row span reach the stylesheet as custom properties the component sets inline, through the block's `vars`, in place of a modifier class per value. The list carries `--gallery-cols-xs`, `--gallery-cols-md` and `--gallery-cols-lg` (below 48rem, from 48rem and from 64rem; a breakpoint that is not set takes the one below it, and the grid has 2 columns with none), and a tile `--gallery-thumbnail-span`. The rendered grid is unchanged: the same computed `grid-template-columns`, `grid-auto-rows` and `grid-row-end` and the same tile boxes at every column count from 1 to 8 and every span from 1 to 150 (compared in Chromium against the previous stylesheet).

  **Public class change.** These modifier classes are no longer written or styled: `BHT__Gallery--xs-1` to `--xs-8`, `--md-1` to `--md-8`, `--lg-1` to `--lg-8` on the root, and `BHT__GalleryThumbnail--span-1` to `--span-150` on a tile. `--cols` is now set on the list (`.BHT__Gallery__list`) from the three custom properties, where it was set on the root: a stylesheet that selected one of the classes, or set `--cols` on the root, sets the custom properties on the list instead. `gallery-thumbnail-spans.ts` is gone from the package, and the stylesheet is about 700 lines shorter.

  `@behivetech/styles` is a major release for the same reason: its `index.css` is the bundle of every component's stylesheet, so the Gallery classes above are gone from it too, and a page that styles through the bundle and selects one of them has to change the same way.

### Minor Changes

- 1af61bc: The last stylesheets of the registry are blocks: Gallery (its grid, thumbnail and lightbox), HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText, the RichTextEditor frame and ImageCardMedia. One definition (`<name>.block.ts`) writes each one's CSS, with the same class names and rules, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText and RichTextEditor take the `styles` override. Each gets its React Native renderer in a later change of this release. The `./styles.css` exports and the other props do not change. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichTextEditor and ImageCard no longer depend on `@behivetech/get-class-name`, and Gallery, SiteFooter and SiteHeader no longer depend on the token package (`@behivetech/tokens`, published as `@behivetech/cms.base-styles` until this release): the app loads the token sheet.

  `@behivetech/blocks.core`: a root or a child declares the run-time custom properties it accepts with `vars` (a camelCase name mapped to a custom property name), and `useBlock` and `childProps` take values for those names only, typed: an unknown name is a type error. The web sets them in the element's `style`, which is then the only inline style a block component has; native ignores them. `cssUrl(url)` quotes and escapes a URL for such a value, and a value with a `;`, `{` or `}` outside a quoted string is skipped. HeroBanner passes its image URLs this way, through `cssUrl`. `vars` is refused under a variant's children. A `@container` block now refuses a brace or a semicolon in its condition. `defineBlock` validates a definition only while developing (where `process.env.NODE_ENV` is not `production`): a production bundle no longer carries the checks, which the builder repeats at build time.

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

- 1af61bc: NavItem, HeroBanner, Gallery, SiteHeader, SiteFooter, Page, SidebarLayout and PrintDocument also have a React Native renderer under the `react-native` export condition, composing the native Link, Button, Modal, Drawer, Spinner and icons where the web does. On native, HeroBanner draws its image under a scrim and its call-to-actions are `Link`s (`onCtaPress` handles a relative `href`); Gallery is a wrapping grid of square thumbnails with a lightbox in a fullscreen `Modal` (no swipe or masonry); SiteHeader and SiteFooter take `onLinkPress` in place of `linkComponent`, and the header's links sit in a `Drawer` below 1024 dp; Page is a screen-filling `View` with no `title` or `description`; SidebarLayout is a row of the sidebar and a scrolling main column; PrintDocument is a scrollable view whose contents entries scroll to their sections, with the paper-only parts left out; NavItem is a link `Pressable` with no `href` or `asChild`. On the web, the SidebarLayout content area names its background color before the `background` that replaces it, so the computed style is unchanged. A new `on-scrim` color token (`--md-sys-color-on-scrim`, white in both schemes) is the text color over an image under a scrim; HeroBanner uses it on the web and on native, and on native now draws its surface color and scrim with no image and aligns its text itself.
- 1af61bc: Blocks: `childProps("name", { className })` merges a class into a child's own on the web (the native `childProps` refuses it), and the `reducedMotion` entry of `media` may hold `web` declarations, so a web-only animation can stop under reduced motion. Table, Skeleton and the Gallery's lightbox stage are block components: one definition (`<name>.block.ts`) writes the web CSS, and each has the `styles` override. The public props and the `./styles.css` export do not change on the web, and the existing class names stay (Skeleton keeps `BHT__Skeleton--text`); Table's cells gain `BHT__Table__header-cell` and `BHT__Table__cell`. The CSS now sits in the `bht` cascade layer, below any unlayered CSS. A Table column's `className` still reaches its header and body cells; Skeleton's pulse still stops under `prefers-reduced-motion`. This change is the web side of all three: Table and Skeleton get a React Native renderer in a later change of this release, and the lightbox stage gets its own with Gallery.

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
- Updated dependencies [159ee29]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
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
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [ae2703d]
  - @behivetech/blocks.core@0.1.0
  - @behivetech/atoms.button@1.1.0
  - @behivetech/hooks.use-image-status@1.0.1
  - @behivetech/icons.arrow-left@1.1.0
  - @behivetech/icons.arrow-right@1.1.0
  - @behivetech/icons.base@1.1.0
  - @behivetech/icons.image@1.1.0
  - @behivetech/atoms.spinner@1.1.0
  - @behivetech/atoms.modal@1.1.0

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Minor Changes

- af02f79: Stylesheets follow one modifier shape: the root's own properties under a modifier sit in `&.Root { … }` and the children it changes in `.Root { &__child { … } }`. Nothing looks different. A minor release for the packages below because of one thing to know when you override these components: the modifiers below now match with two classes instead of one, so a single class passed through `className` no longer overrides the property they set. Use the component's prop for it.

  - `icons.base`: `size` (`width`, `height`)
  - `atoms.price`: `size` (the type scale)
  - `molecules.image-card`: `aspectRatio` on the media (`aspect-ratio`), and the linked card's hover glow
  - `atoms.modal`: `size="fullscreen"`
  - `atoms.tabs`: the selected tab's `color` and indicator
  - `molecules.rich-text-editor`: the invalid border
  - `organisms.gallery`: the column count per breakpoint (`--cols`) and each tile's row span

  `atoms.select` goes the other way for one rule: the open chevron's rotation now matches with two classes instead of three. `atoms.dropdown-menu` and `atoms.toggle` compile to the same rules as before.

### Patch Changes

- 06cf341: Ship a `"use client"` directive at the top of `dist/index.js` and `dist/index.cjs`, so a Next app imports this interactive component directly instead of through its own client re-export file. The rich text editor marks only its `index` entry; the `rich-text` entry stays server-safe. Nothing changes for an app that already re-exports it from a client file.
- Updated dependencies [06cf341]
- Updated dependencies [ece1035]
- Updated dependencies [af02f79]
  - @behivetech/atoms.modal@1.0.0
  - @behivetech/hooks.use-image-status@1.0.0
  - @behivetech/atoms.button@1.0.0
  - @behivetech/atoms.spinner@1.0.0
  - @behivetech/cms.base-styles@1.0.0
  - @behivetech/get-class-name@1.0.0
  - @behivetech/icons.arrow-left@1.0.0
  - @behivetech/icons.arrow-right@1.0.0
  - @behivetech/icons.base@1.0.0
  - @behivetech/icons.image@1.0.0

## 0.1.7

### Patch Changes

- 8fe9fb4: Import icons from their own packages (`@behivetech/icons.<name>`), and the shared stylesheet and types from `@behivetech/icons.base`, instead of `@behivetech/atoms.icon`, which no longer exists.
- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
  - @behivetech/atoms.modal@0.4.3
  - @behivetech/icons.base@0.4.0
  - @behivetech/icons.arrow-left@0.1.0
  - @behivetech/icons.arrow-right@0.1.0
  - @behivetech/icons.image@0.1.0
  - @behivetech/get-class-name@0.1.0
  - @behivetech/atoms.button@0.5.2
  - @behivetech/atoms.spinner@0.4.5
  - @behivetech/hooks.use-image-status@0.1.1

## 0.1.6

### Patch Changes

- Updated dependencies [1b59e66]
- Updated dependencies [b12f0c9]
  - @behivetech/cms.base-styles@0.5.1
  - @behivetech/atoms.button@0.5.1
  - @behivetech/atoms.modal@0.4.2

## 0.1.5

### Patch Changes

- 48c9e6b: Use the shared `hooks.use-image-status` package instead of a local copy.
- Updated dependencies [48c9e6b]
  - @behivetech/hooks.use-image-status@0.1.0

## 0.1.4

### Patch Changes

- cb4aabe: Gallery, SiteFooter and SiteHeader now list `@behivetech/cms.base-styles` in `dependencies` instead of `devDependencies`, because their shipped `.module.scss` source `@use`s its breakpoints. A consumer compiling the source gets the package installed. The published `dist/index.css` is unchanged.
- Updated dependencies [00e81c9]
- Updated dependencies [6534e7a]
  - @behivetech/atoms.modal@0.4.1
  - @behivetech/atoms.icon@0.3.8

## 0.1.3

### Patch Changes

- Updated dependencies [5593d1c]
- Updated dependencies [0e4857f]
  - @behivetech/atoms.modal@0.4.0
  - @behivetech/atoms.icon@0.3.7

## 0.1.2

### Patch Changes

- d20ef90: Document that gallery tiles crop images taller than about 3:1 (the row span is capped at 150 rows), and split `GalleryLightbox` and `Gallery` into smaller components and hooks with no change in behaviour.

## 0.1.1

### Patch Changes

- 8b80e3c: Draw the thumbnail hover glow with the `--brand-glow-violet` token, so it is transparent in Light and violet in Dark like the ImageCard glow.

## 0.1.0

### Minor Changes

- cef5a60: Add `Gallery`: a responsive masonry image grid that opens a swipeable, keyboard-navigable lightbox on a fullscreen `Modal`. `columns` takes a number or `{ xs, md, lg }` (default `{ xs: 2, md: 3, lg: 4 }`), `renderImage` lets an app pass `next/image`, and the lightbox does not wrap.

### Patch Changes

- Updated dependencies [b356876]
- Updated dependencies [408d5a9]
- Updated dependencies [5cb85ef]
- Updated dependencies [cef5a60]
  - @behivetech/atoms.button@0.5.0
  - @behivetech/atoms.icon@0.3.6
  - @behivetech/atoms.modal@0.3.0
