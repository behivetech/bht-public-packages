# @behivetech/atoms.card

## 1.1.7

### Patch Changes

- 6e58091: A Card inside a Drawer, a Modal or another Card now keeps its own rounded corners, background, border and padding: a `padding="none"` Card in a padded panel no longer gets the panel's padding on its body and header, a scrollable panel no longer makes the body of a Card inside it scroll, and the panel's `--card-radius`, `--card-background` and `--card-border` no longer reach a Card in its body. Cards anywhere else look the same.

## 1.1.6

### Patch Changes

- Updated dependencies [5787871]
  - @behivetech/blocks.core@0.4.1

## 1.1.5

### Patch Changes

- 91481e3: The native module of each component now records the token every color property reads, so a brand on React Native recolors it by name: where two tokens share a registry color (`outline-variant` and `surface-variant` in Dark, `surface-container-highest` and `surface-variant` in Light) each keeps its own color. Without a brand nothing renders differently.
- 5db1ccc: Import the generated structure-only web module of the block (`<name>.block.web`) instead of its definition, so a web bundle no longer carries every style value and token of the block, and ship that module in the package. The module leaves out what the web runtime never reads: a variant with nothing to say is `sm: {}`, and only a variant's child copy that carries an `a11y` is listed.
- 6a8560e: A selectable `Card` (`onSelect`) whose header holds no `action` now selects on a click on the header too, on the web as on native: the header passes the click on to the body button and shows the hand pointer, so the whole card is the target. The body stays the one button the keyboard and a screen reader reach, a header with an `action` keeps its clicks to itself, and a plain card still renders in a React Server Component. The docs site's `selectable` QA check says so.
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

## 1.1.4

### Patch Changes

- 0015482: The light scheme's page and base surface are back to `#f9f9f9`: the previous release set `--md-sys-color-background`, `--md-sys-color-surface` and `--md-sys-color-surface-bright` to `#ffffff`, which changed every component's light look, and that change is undone. The components' light fallbacks, the blocks builder's light surface, the docs site's theme builder and behivetech.com return to their earlier values. The dark scheme is unchanged. On the docs site, the backdrop that live examples and QA checks are drawn on is now white in the light scheme; only that preview backdrop changes, not the components.
- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0

## 1.1.3

### Patch Changes

- 3876f4d: The light scheme's page and base surface are now white. `--md-sys-color-background`, `--md-sys-color-surface` and `--md-sys-color-surface-bright` go from `#f9f9f9` to `#ffffff` in the light scheme (`surface-container-lowest` was already `#ffffff`); the container tiers, `surface-dim`, `surface-variant`, the outlines and every on-color keep their values, so a card, a menu or a dialog on a container tier now stands off a white page by one more step. The dark scheme does not change. The components whose built CSS or native styles carry the light surface as a fallback (Card, HeroBanner, the rich text editor's toolbar, SiteHeader, SidebarLayout and PrintDocument on native) now fall back to `#ffffff`, and the blocks builder writes `#ffffff` as the light surface into every block it builds. The docs site and its theme builder start a theme's light page and surface at white too; a hand override of either role still wins. behivetech.com's light page is white, and its light browser-bar tint on a phone is `#ffffff` to match.

## 1.1.2

### Patch Changes

- ee18600: Card on React Native: a press on the header of a tile (`onSelect`) that has no `action` selects the tile, so the whole card is the target; a header with an `action` keeps its own control.
- ee18600: Card: the content of a tappable body (`onSelect`) is centered top to bottom as well as side to side. A short body sat at the top of the 44-point press target, with an empty band under it.
- ee18600: Card: a toggle tile that is on (`onSelect` with `pressed`) fills its body with the selected color, on the web and on React Native, and on React Native the body of a tile dims while it is pressed.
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

- 1af61bc: Button, Badge, Card, Checkbox, TextField and EmptyState are block components: one definition (`<name>.block.ts`) writes the web CSS and the React Native styles, and each has a React Native renderer under the `react-native` export condition. Class names, the `./styles.css` export and the public props do not change on the web; each takes the optional `styles` override, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. A disabled, loading, busy or invalid control adds the matching `aria-*` attribute, and an icon-only Button is square through `min-width`. Card's `./card.module.scss` export now points at `card.block.css`, so Modal and Drawer still bundle Card's styles.

### Patch Changes

- 159ee29: American spelling in READMEs, prop docs and comments (color, behavior, center). No change in behavior.
- 1af61bc: An Expo app that sets `customConditions: ["react-native"]` (Expo's `tsconfig.base` does) type-checks these components against their React Native props: the `react-native` export condition now carries `types` (`dist/native/index.d.ts`) beside the bundle. Web consumers read the same `types` as before.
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

## 0.6.2

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
  - @behivetech/get-class-name@0.1.0

## 0.6.1

### Patch Changes

- 4d3c523: Text in a `Card` body no longer runs past the card's border: a word with no break opportunity (a package name, a path, a URL in inline code) now wraps inside the card instead of overflowing it.

## 0.6.0

### Minor Changes

- 00e81c9: Drawer and Modal now pull in Card's stylesheet through the package (`@behivetech/atoms.card/card.module.scss`) instead of a monorepo-relative path, so the shipped `.module.scss` source compiles outside the monorepo. Card exports `./card.module.scss` for this. The published `dist/index.css` is unchanged.

## 0.5.0

### Minor Changes

- 5593d1c: Add the optional `pressed` prop to `Card`: sets `aria-pressed` on the interactive body button, for toggle tiles such as a multi-select picker. Cards without it render as before.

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

- a7bf591: Add a `scrollableBody` prop to `Card`, and fix selectors that never matched.

  - **New prop:** `scrollableBody` keeps the header fixed and scrolls only the body when the card has a bounded height.
  - **Modal and Drawer** now use `scrollableBody` instead of styling Card's internal classes.
  - **Fix:** Card's `padding` prop and its interactive-body styles now apply. Their selectors were missing the `BHT__` prefix and matched nothing.
  - **Fix:** Modal bodies now scroll.
  - **Fix:** Drawer's left/right and top/bottom panel sizing now applies.

  If your app patched these bugs itself (for example with `.BHT__Card--padding-md .BHT__Card__body-padding` overrides), those patches are no longer needed after upgrading.

## 0.3.1

### Patch Changes

- f8c57db: Generate TypeScript declarations once per build instead of once per format.

  `dist/index.d.cts` is no longer emitted. Nothing referenced it: each package's `exports["."].types` points at `dist/index.d.ts`, which is unchanged and still covers both the `import` and `require` conditions. There are no API, type, or runtime changes.

## 0.3.0

### Minor Changes

- 08d7dd6: class names are namespaced with a BHT__ prefix, and sizing moves to rem

## 0.2.2

### Patch Changes

- e634291: Fixed modal component and updates to others

## 0.2.1

### Patch Changes

- 775262e: 55-58: File manager, theme editor, component catalog, site settings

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
