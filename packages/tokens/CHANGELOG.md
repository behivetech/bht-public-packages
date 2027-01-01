# @behivetech/tokens

## 1.4.0

### Minor Changes

- 91481e3: The generator writes a brand's colors as one table for React Native with `BRAND_NATIVE_OUT` (a `.json` file or a `.ts` module, beside `BRAND_COLORS_ONLY`), from the same options as the web sheet, accents and status colors included, for light and dark. `tokens.scss` is unchanged.
- 444f493: `@behivetech/tokens` exports `tokens.css`, the same sheet as `tokens.scss` in plain CSS (the same custom properties with the same values; only the `//` comments become block comments), written by the same generator run, so an app with no Sass imports it with `@import "@behivetech/tokens/tokens.css";`. The hub and Notes global sheets are now plain CSS: they declare `@layer base, bht;` first and keep their element rules in `base`.

### Patch Changes

- fb5b297: The README says the registry's component CSS is written in the cascade layer `bht` while the token sheet sits in no layer, and shows the `@layer base, bht;` line an app declares. The sections about the generator say they describe the BEhive Tech repository's own commands, and no longer cite the internal contract.

## 1.3.1

### Patch Changes

- 895f7d0: A page that forces light with `data-theme="light"` now declares `color-scheme: light dark` instead of `only light`. Chrome's automatic dark mode repaints a page whose root declares light without dark, so a visitor who switched a site to light still saw it dark (behivetech.com's theme toggle); with `light dark` the page stays light. Under a dark OS, the browser's own scrollbars and form controls may stay dark on a forced-light page.
- 0015482: The light scheme's page and base surface are back to `#f9f9f9`: the previous release set `--md-sys-color-background`, `--md-sys-color-surface` and `--md-sys-color-surface-bright` to `#ffffff`, which changed every component's light look, and that change is undone. The components' light fallbacks, the blocks builder's light surface, the docs site's theme builder and behivetech.com return to their earlier values. The dark scheme is unchanged. On the docs site, the backdrop that live examples and QA checks are drawn on is now white in the light scheme; only that preview backdrop changes, not the components.

## 1.3.0

### Minor Changes

- 3876f4d: The light scheme's page and base surface are now white. `--md-sys-color-background`, `--md-sys-color-surface` and `--md-sys-color-surface-bright` go from `#f9f9f9` to `#ffffff` in the light scheme (`surface-container-lowest` was already `#ffffff`); the container tiers, `surface-dim`, `surface-variant`, the outlines and every on-color keep their values, so a card, a menu or a dialog on a container tier now stands off a white page by one more step. The dark scheme does not change. The components whose built CSS or native styles carry the light surface as a fallback (Card, HeroBanner, the rich text editor's toolbar, SiteHeader, SidebarLayout and PrintDocument on native) now fall back to `#ffffff`, and the blocks builder writes `#ffffff` as the light surface into every block it builds. The docs site and its theme builder start a theme's light page and surface at white too; a hand override of either role still wins. behivetech.com's light page is white, and its light browser-bar tint on a phone is `#ffffff` to match.

### Patch Changes

- 9d6a1ab: A dark theme now tells the browser it is dark. The generated sheets declare `color-scheme: dark` wherever the dark colors apply (the OS asks for dark, or the page sets `data-theme="dark"`) and `color-scheme: light` when the page sets `data-theme="light"`, beside the `light dark` that follows the OS when nothing is forced; a brand sheet made with `BRAND_ID` does the same on its own scope. The browser's scrollbars, form controls and canvas now match the page: on rainbowportalshop.com, which is always dark, a device in light mode no longer draws them light. No color value changed.
- 5487be3: The README now says that the sheet names its font families but ships no font files: a site loads its own fonts from its own origin (`next/font/local` from an `@fontsource` package, or a plain `@font-face`), never from a third-party font host. The README's row for the `BRAND_HEADING_FONT` and `BRAND_BODY_FONT` options now names `next/font/local` where it named `next/font/google`; the generator did not change.

## 1.2.0

### Minor Changes

- ee18600: Info is blue, error stays red: `--color-info` is now the blue `#4299e1` (it was the tertiary role, which is pink in the Dark scheme and read as an error), with `--color-info-surface` (the same blue at 15%), `--color-info-inverse` (the info tone for the inverse surface) and the new `--color-info-text` (Light `#005a96`, Dark `#9ecaff`, at least 4.5:1 on every surface and on the 15% tint), and the block tokens `color.info`, `color.infoText` and `color.infoSurface`. The Badge `info` variant and the Notice `info` icon use them, on the web and on React Native; the platform brand sheets no longer override `--color-info` with their tertiary color.

## 1.1.1

### Patch Changes

- 6ebfcd3: Republished through npm trusted publishing; no code change.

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
- 94b9d1c: New token generator option `BRAND_ID`: with `BRAND_COLORS_ONLY=1` it scopes the sheet to `[data-brand="<id>"]` instead of `:root` (the dark selectors name the brand on the root element or on any element below it), so several brands share one deployment and `data-brand` switches the theme with no rebuild. The scoped sheet also declares the `--color-*` aliases that read a color role on the brand's own element, so a brand below the root colors everything inside it. The regenerate command in a sheet's banner now includes `BRAND_NEUTRAL_CHROMA`. Without `BRAND_ID`, the output is unchanged.
- 660e5db: The token generator takes `BRAND_ON_CONTAINER=white` (with `BRAND_TONE_MAP=neon`): in the dark scheme every container, of the four roles and of every accent, carries pure white text instead of the seed color, and the run fails naming the pair when white is under 4.5:1 on a container. Unset, the output is byte for byte what it was.
- ae2703d: Renamed: `@behivetech/cms.base-styles` is now `@behivetech/tokens`. It is the same package (the token sheet and the breakpoints), continuing from 1.0.0 under the new name, and the rename itself changes nothing in the sheets. Install `@behivetech/tokens` and change `@behivetech/cms.base-styles/` to `@behivetech/tokens/` in your `@use` and `import` lines (`@use "@behivetech/tokens/tokens.scss"`, `@use "@behivetech/tokens/breakpoints.scss"`). The old name is deprecated on npm and gets no further versions.

  New entry `@behivetech/tokens/wcag` (an ES module, with types): `contrast(a, b)`, `luminance(hex)` and `MIN_TEXT_CONTRAST`, the WCAG 2 contrast math the token generator checks its color pairs with and `@behivetech/blocks.builder` measures a block's colors with. A color is `#` and six hex digits; anything else throws a `TypeError`.

### Patch Changes

- 1af61bc: `breakpoints.scss` and the `breakpoints` export are now generated from one table, and the token generator also writes typed token modules (the token references, the web fallbacks and a native token object for light and dark) for the block packages, as internal files that are not published as entry points. `tokens.scss` and `breakpoints.scss` are byte for byte unchanged.

## 1.0.0

This version and the ones below it were published as `@behivetech/cms.base-styles`, the name this package had until it was renamed `@behivetech/tokens`.

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

## 0.5.1

### Patch Changes

- 1b59e66: Spell the brand "BEhive" in the READMEs, examples and the scaffolded site README.

## 0.5.0

### Minor Changes

- 057cd6c: Add the `--brand-glow-violet` token for the soft halo an object (a card or tile) throws on hover: transparent in Light, brand violet at 55% in Dark. The generator writes it beside the toast stripes. Glow never goes on text.

## 0.4.0

### Minor Changes

- 9a4d469: The default theme's toast stripes reach 3:1 against `inverse-surface` in Light and Dark. `--color-success-inverse` and `--color-warning-inverse` get Dark values (`#006d3c`, `#944b00`), and a new `--color-error-inverse` is `#ff5449` in Light and `#ba1a1a` in Dark. Light success and warning still follow `--color-success` and `--color-warning`, but the Dark stripes no longer do: an app that recolours the stripes overrides `--color-success-inverse`, `--color-warning-inverse` or `--color-error-inverse` instead. The values come from per-mode `--stripe-*` helpers (internal) aliased from the plain `:root`, so an app sheet loaded after `tokens.scss` still overrides them. A colors-only brand sheet now sets `--color-error-inverse: var(--md-sys-color-error-container)` so its error stripe is unchanged.
- 03caaed: New tokens `--color-success-inverse` and `--color-warning-inverse` for accents on `inverse-surface` (a toast stripe). `tokens.scss` defaults them to `var(--color-success)` and `var(--color-warning)`, so they resolve to `#48bb78` and `#ed8936` and nothing changes for an existing consumer; one that overrides only `--color-success` keeps its own green on the Light stripe (see the default-theme stripes changeset for Dark). A `BRAND_COLORS_ONLY` sheet with `green` and `orange` accents aliases them to `--brand-green-container` and the new `--brand-orange-inverse`.
- 360d1b5: The token generator gains opt-in options for a neon brand: `BRAND_TONE_MAP=neon` with `BRAND_SECONDARY` and `BRAND_ERROR` (seeds kept at full chroma, with pure-black text on every neon fill), `BRAND_NEUTRAL=hue:chroma` (a tinted neutral palette and near-black dark surfaces), `BRAND_ACCENTS` (extra hue families as `--brand-*` tokens, plus `--brand-rainbow`), and `BRAND_HEADING_FONT`, `BRAND_BODY_FONT`, `BRAND_HEADING_WEIGHT` and `BRAND_MEDIUM_WEIGHT` for the type scale. Every option is off by default: `tokens.scss` is generated exactly as before and no consumer's theme changes. `BRAND_OUT` now resolves a relative path against the directory the command was started in, so `BRAND_OUT=apps/the-behive/src/app/brand.scss` works from the repo root. See the README for the-behive's command line.

### Patch Changes

- 2b90ddc: Internal refactor of the token generator: `scripts/generateTokens.mjs` is split into modules under 300 lines each, and its option documentation moves to `scripts/options.md`. The generated `tokens.scss` is byte-identical.

## 0.3.3

### Patch Changes

- 0c52e51: Each published package now says what it is and where its docs are: `description` from the README's first paragraph, and `homepage` plus a `Docs:` line in the README pointing at the package's page on the docs site, all applied at publish time from one source. Seven READMEs that still said "TODO" have a summary; `@behivetech/atoms.stat` and `@behivetech/cms.base-styles` have a README at all; the hand-written props tables are gone from the READMEs, since the Props tab on the site is generated from the interface.

## 0.3.2

### Patch Changes

- c733fc5: Published to the public npm registry (registry.npmjs.org, access public, with provenance) instead of GitHub Packages. Install with no registry configuration: `pnpm add @behivetech/atoms.button`. The versions already on GitHub Packages stay there; nothing in the packages changed.

## 0.3.1

### Patch Changes

- 73b2417: Surfaces, backgrounds and outlines are now true greys rather than tinted with the brand color. Every accent color stays the same.

  The light surface goes from `#fdf7ff` (faint lavender) to `#f9f9f9`, and the dark surface to `#131313`.

  The generator now defaults neutral chroma to 0. Set `BRAND_NEUTRAL_CHROMA` to bring back tinted neutrals for a brand that wants them.

## 0.3.0

### Minor Changes

- a7bf591: Generate Material Design 3 tokens. `tokens.scss` is now produced by `scripts/generateTokens.mjs` (run it with `pnpm --filter @behivetech/cms.base-styles tokens`) using `@material/material-color-utilities`.

  What it emits:

  - **`--md-sys-*` tokens:** color roles for light and dark schemes, the type scale, elevation, shape, state-layer opacities and motion.
  - **Theme selection:** the OS setting picks the scheme, and `data-theme="light" | "dark"` on the root forces one.

  The pre-MD3 names (`--color-*`, `--radius-*`, `--shadow-*`, `--transition-*`) still work. They now point at the matching MD3 values and are scheduled for removal.

  **Visible change:** the default palette is now generated from BeHive purple `#2C1760` (the `tonalspot` scheme) instead of the old indigo. Apps can generate their own colors only with `BRAND_SOURCE`, `BRAND_SCHEME`, `BRAND_COLORS_ONLY=1` and `BRAND_OUT`.

## 0.2.0

### Minor Changes

- 08d7dd6: class names are namespaced with a BHT__ prefix, and sizing moves to rem

## 0.1.2

### Patch Changes

- d0111c4: transient layers (dropdown, toast, tooltip) now stack above surfaces

  --z-dropdown moves 100 to 450 so Select and DropdownMenu popups render above
  Modal (400) and sticky headers (200). Every overlay atom portals its content to
  document.body, so a popup is a sibling of the modal that spawned it rather than
  a descendant, and raw z-index is the only thing ordering them. Inline fallbacks
  are corrected too, for consumers importing an atom's CSS without base-styles'
  tokens.

## 0.1.1

### Patch Changes

- cbe4e02: 36: MCP server, agents and other various fix

## 0.1.0

### Minor Changes

- 4f8f5a7: Adding cms admin dashboard

## 0.0.1

### Patch Changes

- 1349dd8: Add CSS reset to tokens.scss and admin.scss; refactor admin pages to use a shared AdminLayout instead of duplicated HTML boilerplate
- 1349dd8: Fixing some layout issues
