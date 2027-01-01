# @behivetech/organisms.hero-banner

## 2.0.6

### Patch Changes

- Updated dependencies [5787871]
  - @behivetech/blocks.core@0.4.1
  - @behivetech/atoms.link@1.1.1

## 2.0.5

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
- Updated dependencies [91481e3]
- Updated dependencies [5db1ccc]
- Updated dependencies [2db7460]
- Updated dependencies [e912be3]
  - @behivetech/blocks.core@0.4.0
  - @behivetech/atoms.link@1.1.0

## 2.0.4

### Patch Changes

- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0
  - @behivetech/atoms.link@1.0.3

## 2.0.3

### Patch Changes

- 06058bf: HeroBanner's background on the web, what shows with no image or one that fails to load, is the scrim color, as on native, instead of the surface color. In the light scheme the white headline and line under it sat on a gray banner at about 3:1 and 2.6:1; they now read at full contrast. A banner with an image looks the same once the image has loaded; the color behind it, seen while it loads and through any transparent part of it, is now the scrim color (near black) instead of the surface color, and a banner with no image is near black in the light scheme too.
- 3876f4d: The light scheme's page and base surface are now white. `--md-sys-color-background`, `--md-sys-color-surface` and `--md-sys-color-surface-bright` go from `#f9f9f9` to `#ffffff` in the light scheme (`surface-container-lowest` was already `#ffffff`); the container tiers, `surface-dim`, `surface-variant`, the outlines and every on-color keep their values, so a card, a menu or a dialog on a container tier now stands off a white page by one more step. The dark scheme does not change. The components whose built CSS or native styles carry the light surface as a fallback (Card, HeroBanner, the rich text editor's toolbar, SiteHeader, SidebarLayout and PrintDocument on native) now fall back to `#ffffff`, and the blocks builder writes `#ffffff` as the light surface into every block it builds. The docs site and its theme builder start a theme's light page and surface at white too; a hand override of either role still wins. behivetech.com's light page is white, and its light browser-bar tint on a phone is `#ffffff` to match.
  - @behivetech/atoms.link@1.0.2

## 2.0.2

### Patch Changes

- ee18600: HeroBanner on React Native: the image covers the whole banner. It stopped short of the right and bottom edges by the banner's padding.
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
  - @behivetech/blocks.core@0.2.0
  - @behivetech/atoms.link@1.0.2

## 2.0.1

### Patch Changes

- 9a48cc5: The keyboard focus ring is drawn in the primary color instead of the secondary one, so it matches the theme's main accent (a tab's ring now matches its active indicator).
- Updated dependencies [9a48cc5]
- Updated dependencies [6ebfcd3]
  - @behivetech/atoms.link@1.0.1
  - @behivetech/blocks.core@0.1.1

## 2.0.0

### Major Changes

- 1784ff5: Remove the CMS block files and legacy props. The package no longer exports `schema`, `meta`, `migrations`, `heroBannerSchema`, `heroBannerMeta` or `heroBannerMigrations`, no longer depends on `@behivetech/cms.types`, and drops the `ctaLabel` and `ctaHref` props: pass `ctaButtons={[{ label, href }]}` instead.

### Minor Changes

- 1af61bc: The last stylesheets of the registry are blocks: Gallery (its grid, thumbnail and lightbox), HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText, the RichTextEditor frame and ImageCardMedia. One definition (`<name>.block.ts`) writes each one's CSS, with the same class names and rules, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText and RichTextEditor take the `styles` override. Each gets its React Native renderer in a later change of this release. The `./styles.css` exports and the other props do not change. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichTextEditor and ImageCard no longer depend on `@behivetech/get-class-name`, and Gallery, SiteFooter and SiteHeader no longer depend on the token package (`@behivetech/tokens`, published as `@behivetech/cms.base-styles` until this release): the app loads the token sheet.

  `@behivetech/blocks.core`: a root or a child declares the run-time custom properties it accepts with `vars` (a camelCase name mapped to a custom property name), and `useBlock` and `childProps` take values for those names only, typed: an unknown name is a type error. The web sets them in the element's `style`, which is then the only inline style a block component has; native ignores them. `cssUrl(url)` quotes and escapes a URL for such a value, and a value with a `;`, `{` or `}` outside a quoted string is skipped. HeroBanner passes its image URLs this way, through `cssUrl`. `vars` is refused under a variant's children. A `@container` block now refuses a brace or a semicolon in its condition. `defineBlock` validates a definition only while developing (where `process.env.NODE_ENV` is not `production`): a production bundle no longer carries the checks, which the builder repeats at build time.

- 1af61bc: NavItem, HeroBanner, Gallery, SiteHeader, SiteFooter, Page, SidebarLayout and PrintDocument also have a React Native renderer under the `react-native` export condition, composing the native Link, Button, Modal, Drawer, Spinner and icons where the web does. On native, HeroBanner draws its image under a scrim and its call-to-actions are `Link`s (`onCtaPress` handles a relative `href`); Gallery is a wrapping grid of square thumbnails with a lightbox in a fullscreen `Modal` (no swipe or masonry); SiteHeader and SiteFooter take `onLinkPress` in place of `linkComponent`, and the header's links sit in a `Drawer` below 1024 dp; Page is a screen-filling `View` with no `title` or `description`; SidebarLayout is a row of the sidebar and a scrolling main column; PrintDocument is a scrollable view whose contents entries scroll to their sections, with the paper-only parts left out; NavItem is a link `Pressable` with no `href` or `asChild`. On the web, the SidebarLayout content area names its background color before the `background` that replaces it, so the computed style is unchanged. A new `on-scrim` color token (`--md-sys-color-on-scrim`, white in both schemes) is the text color over an image under a scrim; HeroBanner uses it on the web and on native, and on native now draws its surface color and scrim with no image and aligns its text itself.
- 660e5db: HeroBanner takes two optional props for phones: `imageUrlPhone`, artwork shown at 40rem and under, and `phoneContentAlign="bottom"`, which puts the content at the bottom there. Both default to today's behavior. The image now reaches the stylesheet as the custom properties `--hero-banner-image` and `--hero-banner-image-phone` instead of an inline `background-image`.

### Patch Changes

- 159ee29: American spelling in READMEs, prop docs and comments (color, behavior, center). No change in behavior.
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
- Updated dependencies [ae2703d]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [57b05d5]
- Updated dependencies [c0a26b2]
- Updated dependencies [ae2703d]
- Updated dependencies [ae2703d]
  - @behivetech/blocks.core@0.1.0
  - @behivetech/atoms.link@1.0.0

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Patch Changes

- Updated dependencies [ece1035]
  - @behivetech/cms.types@1.0.0
  - @behivetech/get-class-name@1.0.0

## 0.8.4

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
  - @behivetech/get-class-name@0.1.0

## 0.8.3

### Patch Changes

- 0e4857f: Ship the `.meta.ts`, `.schema.ts` and `.migrations.ts` modules in the package `files`, so the published `index.ts` resolves its imports.

## 0.8.2

### Patch Changes

- a950f60: HeroBanner reads the scrim's darkness from the `--hero-banner-scrim-opacity` custom property. The default stays 0.4, so existing uses are unchanged; a site can raise it to keep the text readable over any photo.

## 0.8.1

### Patch Changes

- Updated dependencies [967360f]
  - @behivetech/cms.types@0.5.2

## 0.8.0

### Minor Changes

- 036c10f: The root class is `BHT__HeroBanner`, PascalCase like every other component (it was `BHT__hero-banner`); child and modifier classes follow (`BHT__HeroBanner__cta`, `BHT__HeroBanner--align-left`). Nothing else changed. Styles that targeted the old class name from outside the component need the new one — though the convention is to add a modifier or prop to the component rather than style its classes from elsewhere.

### Patch Changes

- 0c52e51: Each published package now says what it is and where its docs are: `description` from the README's first paragraph, and `homepage` plus a `Docs:` line in the README pointing at the package's page on the docs site, all applied at publish time from one source. Seven READMEs that still said "TODO" have a summary; `@behivetech/atoms.stat` and `@behivetech/cms.base-styles` have a README at all; the hand-written props tables are gone from the READMEs, since the Props tab on the site is generated from the interface.

## 0.7.3

### Patch Changes

- c733fc5: Published to the public npm registry (registry.npmjs.org, access public, with provenance) instead of GitHub Packages. Install with no registry configuration: `pnpm add @behivetech/atoms.button`. The versions already on GitHub Packages stay there; nothing in the packages changed.
- Updated dependencies [c733fc5]
  - @behivetech/cms.types@0.5.1

## 0.7.2

### Patch Changes

- e3bf015: Live examples are `<name>.example.tsx` (was `<name>.composition.tsx`), following template 0.4.0 of the component registry: the published `files` list and the docs site's Examples tab use the new name. No component code changed.

## 0.7.1

### Patch Changes

- 726a7ab: The component registry is now the bht-component-registry template, adopted into this repo: every package lives at `registry/behivetech/<category>/<name>` and builds with the template's shared env. Published output is the same code; the class-name helper is bundled into each package instead of being a runtime dependency on `@behivetech/get-class-name`, the tarball now ships `README.md`, the source, the compositions and a `docs.json` the docs site reads, and each package declares `license: MIT`.

## 0.7.0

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

## 0.6.2

### Patch Changes

- f8c57db: Generate TypeScript declarations once per build instead of once per format.

  `dist/index.d.cts` is no longer emitted. Nothing referenced it: each package's `exports["."].types` points at `dist/index.d.ts`, which is unchanged and still covers both the `import` and `require` conditions. There are no API, type, or runtime changes.

## 0.6.1

### Patch Changes

- 0e22d45: Adding react hoook form with form item managed and a couple oof fixes

## 0.6.0

### Minor Changes

- 08d7dd6: class names are namespaced with a BHT__ prefix, and sizing moves to rem

## 0.5.1

### Patch Changes

- Updated dependencies [1f115ff]
  - @behivetech/cms.types@0.5.0

## 0.5.0

### Minor Changes

- 1827923: Add two optional exports to the component package contract: migrations, which

### Patch Changes

- Updated dependencies [1827923]
  - @behivetech/cms.types@0.4.0

## 0.4.0

### Minor Changes

- c022cef: Add `textarea`, `array` and `group` schema field types, plus `hint` and the

### Patch Changes

- Updated dependencies [c022cef]
  - @behivetech/cms.types@0.3.0

## 0.3.1

### Patch Changes

- e3930b0: 41-45: Site management and public content API
- Updated dependencies [e3930b0]
  - @behivetech/cms.types@0.2.1

## 0.3.0

### Minor Changes

- 0093827: feat(cms.types)!: make ComponentSchema an ordered field list

### Patch Changes

- Updated dependencies [0093827]
  - @behivetech/cms.types@0.2.0

## 0.2.0

### Minor Changes

- 210f9a4: 36: Move editor, registry, and renderer into cms-admin
- 4740f69: 35: Slim cms/types down to interfaces only

### Patch Changes

- cbe4e02: 36: MCP server, agents and other various fix
- Updated dependencies [4740f69]
- Updated dependencies [cbe4e02]
  - @behivetech/cms.types@0.1.0
  - @behivetech/get-class-name@0.0.6

## 0.1.0

### Minor Changes

- 4f8f5a7: Adding cms admin dashboard

## 0.0.1

### Patch Changes

- Updated dependencies [281fb43]
  - @behivetech/cms.types@0.0.6
