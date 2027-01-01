# @behivetech/organisms.site-header

## 1.1.7

### Patch Changes

- @behivetech/atoms.drawer@1.2.4

## 1.1.6

### Patch Changes

- 41e3368: A click near two close controls reaches the right one: the invisible click area of the Button, Select, Toggle, NavItem and Toast actions is exactly the control's own size with a mouse, so it no longer reaches over a neighbor, and stays 48px on a touch screen (`pointer: coarse`). A dense NavItem is 48px high on touch. The site header's menu, the module menu, the settings and admin local navs and the guidebook's switch rows give each control 48px of room on touch.
- Updated dependencies [41e3368]
- Updated dependencies [5787871]
  - @behivetech/atoms.button@1.2.1
  - @behivetech/atoms.nav-item@1.3.1
  - @behivetech/blocks.core@0.4.1
  - @behivetech/atoms.drawer@1.2.3
  - @behivetech/icons.base@1.1.5
  - @behivetech/icons.menu@1.1.1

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
- Updated dependencies [22beeb9]
- Updated dependencies [d895db1]
- Updated dependencies [e912be3]
- Updated dependencies [8fbdc30]
  - @behivetech/blocks.core@0.4.0
  - @behivetech/atoms.button@1.2.0
  - @behivetech/atoms.drawer@1.2.2
  - @behivetech/atoms.nav-item@1.3.0
  - @behivetech/icons.base@1.1.4
  - @behivetech/icons.menu@1.1.1

## 1.1.4

### Patch Changes

- 0015482: The light scheme's page and base surface are back to `#f9f9f9`: the previous release set `--md-sys-color-background`, `--md-sys-color-surface` and `--md-sys-color-surface-bright` to `#ffffff`, which changed every component's light look, and that change is undone. The components' light fallbacks, the blocks builder's light surface, the docs site's theme builder and behivetech.com return to their earlier values. The dark scheme is unchanged. On the docs site, the backdrop that live examples and QA checks are drawn on is now white in the light scheme; only that preview backdrop changes, not the components.
- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0
  - @behivetech/atoms.button@1.1.3
  - @behivetech/atoms.drawer@1.2.1
  - @behivetech/atoms.nav-item@1.2.1
  - @behivetech/icons.base@1.1.3

## 1.1.3

### Patch Changes

- 06058bf: The note on the menu button's own focus return says why it stays now that Drawer returns focus itself: the menu opens only after the Drawer's code has loaded, which can take longer than the Drawer's one-second window for a pressed button. No behavior change.
- 3876f4d: The light scheme's page and base surface are now white. `--md-sys-color-background`, `--md-sys-color-surface` and `--md-sys-color-surface-bright` go from `#f9f9f9` to `#ffffff` in the light scheme (`surface-container-lowest` was already `#ffffff`); the container tiers, `surface-dim`, `surface-variant`, the outlines and every on-color keep their values, so a card, a menu or a dialog on a container tier now stands off a white page by one more step. The dark scheme does not change. The components whose built CSS or native styles carry the light surface as a fallback (Card, HeroBanner, the rich text editor's toolbar, SiteHeader, SidebarLayout and PrintDocument on native) now fall back to `#ffffff`, and the blocks builder writes `#ffffff` as the light surface into every block it builds. The docs site and its theme builder start a theme's light page and surface at white too; a hand override of either role still wins. behivetech.com's light page is white, and its light browser-bar tint on a phone is `#ffffff` to match.
- Updated dependencies [06058bf]
- Updated dependencies [9d6a1ab]
- Updated dependencies [06058bf]
- Updated dependencies [06058bf]
  - @behivetech/atoms.drawer@1.2.0
  - @behivetech/atoms.nav-item@1.2.0
  - @behivetech/atoms.button@1.1.2
  - @behivetech/icons.base@1.1.2

## 1.1.2

### Patch Changes

- ee18600: SiteHeader on React Native: a long brand stays on one line and ends in an ellipsis, so the menu button keeps its place. It used to push the button against the edge of the bar.
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
  - @behivetech/atoms.drawer@1.1.2
  - @behivetech/blocks.core@0.2.0
  - @behivetech/atoms.button@1.1.2
  - @behivetech/atoms.nav-item@1.1.2
  - @behivetech/icons.base@1.1.2

## 1.1.1

### Patch Changes

- ebbb7ea: Package metadata and the Button docs no longer point at one site's design file or quote its contrast numbers: the `registry.design` links are removed from ten packages, and the Button README and prop docs describe the label-color hook in general terms.
- Updated dependencies [ebbb7ea]
- Updated dependencies [9a48cc5]
- Updated dependencies [6ebfcd3]
  - @behivetech/atoms.button@1.1.1
  - @behivetech/atoms.nav-item@1.1.1
  - @behivetech/blocks.core@0.1.1
  - @behivetech/icons.base@1.1.1
  - @behivetech/icons.menu@1.1.1
  - @behivetech/atoms.drawer@1.1.1

## 1.1.0

### Minor Changes

- 1af61bc: The last stylesheets of the registry are blocks: Gallery (its grid, thumbnail and lightbox), HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText, the RichTextEditor frame and ImageCardMedia. One definition (`<name>.block.ts`) writes each one's CSS, with the same class names and rules, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText and RichTextEditor take the `styles` override. Each gets its React Native renderer in a later change of this release. The `./styles.css` exports and the other props do not change. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichTextEditor and ImageCard no longer depend on `@behivetech/get-class-name`, and Gallery, SiteFooter and SiteHeader no longer depend on the token package (`@behivetech/tokens`, published as `@behivetech/cms.base-styles` until this release): the app loads the token sheet.

  `@behivetech/blocks.core`: a root or a child declares the run-time custom properties it accepts with `vars` (a camelCase name mapped to a custom property name), and `useBlock` and `childProps` take values for those names only, typed: an unknown name is a type error. The web sets them in the element's `style`, which is then the only inline style a block component has; native ignores them. `cssUrl(url)` quotes and escapes a URL for such a value, and a value with a `;`, `{` or `}` outside a quoted string is skipped. HeroBanner passes its image URLs this way, through `cssUrl`. `vars` is refused under a variant's children. A `@container` block now refuses a brace or a semicolon in its condition. `defineBlock` validates a definition only while developing (where `process.env.NODE_ENV` is not `production`): a production bundle no longer carries the checks, which the builder repeats at build time.

- 1af61bc: NavItem, HeroBanner, Gallery, SiteHeader, SiteFooter, Page, SidebarLayout and PrintDocument also have a React Native renderer under the `react-native` export condition, composing the native Link, Button, Modal, Drawer, Spinner and icons where the web does. On native, HeroBanner draws its image under a scrim and its call-to-actions are `Link`s (`onCtaPress` handles a relative `href`); Gallery is a wrapping grid of square thumbnails with a lightbox in a fullscreen `Modal` (no swipe or masonry); SiteHeader and SiteFooter take `onLinkPress` in place of `linkComponent`, and the header's links sit in a `Drawer` below 1024 dp; Page is a screen-filling `View` with no `title` or `description`; SidebarLayout is a row of the sidebar and a scrolling main column; PrintDocument is a scrollable view whose contents entries scroll to their sections, with the paper-only parts left out; NavItem is a link `Pressable` with no `href` or `asChild`. On the web, the SidebarLayout content area names its background color before the `background` that replaces it, so the computed style is unchanged. A new `on-scrim` color token (`--md-sys-color-on-scrim`, white in both schemes) is the text color over an image under a scrim; HeroBanner uses it on the web and on native, and on native now draws its surface color and scrim with no image and aligns its text itself.

### Patch Changes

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
  - @behivetech/icons.base@1.1.0
  - @behivetech/icons.menu@1.1.0
  - @behivetech/atoms.drawer@1.1.0
  - @behivetech/atoms.nav-item@1.1.0

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Patch Changes

- 06cf341: Ship a `"use client"` directive at the top of `dist/index.js` and `dist/index.cjs`, so a Next app imports this interactive component directly instead of through its own client re-export file. The rich text editor marks only its `index` entry; the `rich-text` entry stays server-safe. Nothing changes for an app that already re-exports it from a client file.
- Updated dependencies [06cf341]
- Updated dependencies [ece1035]
- Updated dependencies [af02f79]
  - @behivetech/atoms.drawer@1.0.0
  - @behivetech/atoms.button@1.0.0
  - @behivetech/atoms.nav-item@1.0.0
  - @behivetech/cms.base-styles@1.0.0
  - @behivetech/get-class-name@1.0.0
  - @behivetech/icons.base@1.0.0
  - @behivetech/icons.menu@1.0.0

## 0.1.6

### Patch Changes

- 8fe9fb4: Import icons from their own packages (`@behivetech/icons.<name>`), and the shared stylesheet and types from `@behivetech/icons.base`, instead of `@behivetech/atoms.icon`, which no longer exists.
- 8fe9fb4: Load the Drawer (Radix Dialog) on demand: it is fetched when the pointer or focus reaches the menu button, and at the latest when the button is pressed, so a page that renders the header does not carry it until a phone reader opens the menu. Focus, Escape and focus return are unchanged. The menu icon comes from `@behivetech/icons.menu`.
- 8fe9fb4: The menu button reports `aria-expanded="true"` only once the Drawer's code has loaded, so assistive technology is never told about a dialog that is not there yet; a failed load leaves the menu closed and the next tap tries again.
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
  - @behivetech/atoms.drawer@0.4.10
  - @behivetech/icons.base@0.4.0
  - @behivetech/icons.menu@0.1.0
  - @behivetech/get-class-name@0.1.0
  - @behivetech/atoms.button@0.5.2
  - @behivetech/atoms.nav-item@0.5.2

## 0.1.5

### Patch Changes

- Updated dependencies [1b59e66]
- Updated dependencies [b12f0c9]
  - @behivetech/cms.base-styles@0.5.1
  - @behivetech/atoms.button@0.5.1
  - @behivetech/atoms.drawer@0.4.9
  - @behivetech/atoms.nav-item@0.5.1

## 0.1.4

### Patch Changes

- cb4aabe: Gallery, SiteFooter and SiteHeader now list `@behivetech/cms.base-styles` in `dependencies` instead of `devDependencies`, because their shipped `.module.scss` source `@use`s its breakpoints. A consumer compiling the source gets the package installed. The published `dist/index.css` is unchanged.
- Updated dependencies [00e81c9]
- Updated dependencies [6534e7a]
  - @behivetech/atoms.drawer@0.4.8
  - @behivetech/atoms.icon@0.3.8

## 0.1.3

### Patch Changes

- Updated dependencies [0e4857f]
  - @behivetech/atoms.icon@0.3.7
  - @behivetech/atoms.drawer@0.4.7

## 0.1.2

### Patch Changes

- Updated dependencies [b356876]
- Updated dependencies [408d5a9]
- Updated dependencies [5cb85ef]
  - @behivetech/atoms.button@0.5.0
  - @behivetech/atoms.icon@0.3.6
  - @behivetech/atoms.drawer@0.4.6

## 0.1.1

### Patch Changes

- c1ffc73: Publish from the release workflow so the package's npm trusted publisher is validated.

## 0.1.0

### Minor Changes

- ee25c3c: Add `SiteHeader`: brand, nav links, optional actions and a menu button that opens the links in a right-hand `Drawer` while the header is narrower than 64rem (a container query on the header's own width). The README notes that the root is an inline-size container and needs a definite width.

### Patch Changes

- Updated dependencies [ee25c3c]
  - @behivetech/atoms.nav-item@0.5.0
