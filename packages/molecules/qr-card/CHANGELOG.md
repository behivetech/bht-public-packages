# @behivetech/molecules.qr-card

## 1.2.1

### Patch Changes

- Updated dependencies [6e58091]
  - @behivetech/atoms.card@1.1.7

## 1.2.0

### Minor Changes

- 7b5a96a: `QrCard` takes an optional `topName`, a small line above the title, and an optional `compact` size that prints at 3.5 x 5.25 in so four cards fit a Letter sheet; cards that pass neither look as they did.

### Patch Changes

- Updated dependencies [5787871]
  - @behivetech/blocks.core@0.4.1
  - @behivetech/atoms.card@1.1.6
  - @behivetech/atoms.qr-code@1.2.3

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
- Updated dependencies [6a8560e]
- Updated dependencies [e912be3]
- Updated dependencies [8fbdc30]
  - @behivetech/blocks.core@0.4.0
  - @behivetech/atoms.card@1.1.5
  - @behivetech/atoms.qr-code@1.2.2

## 1.1.4

### Patch Changes

- Updated dependencies [8fccee4]
- Updated dependencies [0015482]
  - @behivetech/blocks.core@0.3.0
  - @behivetech/atoms.card@1.1.4
  - @behivetech/atoms.qr-code@1.2.1

## 1.1.3

### Patch Changes

- Updated dependencies [3876f4d]
  - @behivetech/atoms.card@1.1.3
  - @behivetech/atoms.qr-code@1.2.0

## 1.1.2

### Patch Changes

- ee18600: QrCard: in a card narrower than its 24rem the QR code is drawn at the card's width but never below 6rem (1 in), the smallest size that scans reliably, and the card grows taller than its 2/3 box to hold the code and the printed address, so nothing overlaps or clips; a card at full width looks as before. QrCode: `QR_CODE_MIN_SIZE`, the 6rem floor, is now exported from the package entry.
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
  - @behivetech/atoms.card@1.1.2
  - @behivetech/blocks.core@0.2.0
  - @behivetech/atoms.qr-code@1.2.0

## 1.1.1

### Patch Changes

- ebbb7ea: Package metadata and the Button docs no longer point at one site's design file or quote its contrast numbers: the `registry.design` links are removed from ten packages, and the Button README and prop docs describe the label-color hook in general terms.
- 6ebfcd3: Republished through npm trusted publishing; no code change.
- Updated dependencies [ebbb7ea]
- Updated dependencies [9a48cc5]
- Updated dependencies [6ebfcd3]
  - @behivetech/atoms.qr-code@1.1.1
  - @behivetech/atoms.card@1.1.1
  - @behivetech/blocks.core@0.1.1

## 1.1.0

### Minor Changes

- 1af61bc: The last stylesheets of the registry are blocks: Gallery (its grid, thumbnail and lightbox), HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText, the RichTextEditor frame and ImageCardMedia. One definition (`<name>.block.ts`) writes each one's CSS, with the same class names and rules, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText and RichTextEditor take the `styles` override. Each gets its React Native renderer in a later change of this release. The `./styles.css` exports and the other props do not change. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichTextEditor and ImageCard no longer depend on `@behivetech/get-class-name`, and Gallery, SiteFooter and SiteHeader no longer depend on the token package (`@behivetech/tokens`, published as `@behivetech/cms.base-styles` until this release): the app loads the token sheet.

  `@behivetech/blocks.core`: a root or a child declares the run-time custom properties it accepts with `vars` (a camelCase name mapped to a custom property name), and `useBlock` and `childProps` take values for those names only, typed: an unknown name is a type error. The web sets them in the element's `style`, which is then the only inline style a block component has; native ignores them. `cssUrl(url)` quotes and escapes a URL for such a value, and a value with a `;`, `{` or `}` outside a quoted string is skipped. HeroBanner passes its image URLs this way, through `cssUrl`. `vars` is refused under a variant's children. A `@container` block now refuses a brace or a semicolon in its condition. `defineBlock` validates a definition only while developing (where `process.env.NODE_ENV` is not `production`): a production bundle no longer carries the checks, which the builder repeats at build time.

- 1af61bc: ConfirmDialog, PageHeader, PageState, ImageCard, QrCard, FileDropzone and RichText have a React Native renderer under the `react-native` export condition, built from the same blocks, and compose the native renderers of the components they are made of (ConfirmDialog the native Modal and Button, QrCard and ImageCard the native Card, PageState the native Spinner). Each takes the web's props, with `style` in place of `className` and without `headingLevel` (React Native has one heading role); each README lists the rest. PageState moves the screen reader's focus to the title of an error and announces `loading` on iOS. ImageCard takes an `Image` element as `media`, swaps it for an icon when it calls `onError`, and has `href` and `onPress` in place of `linkComponent`. FileDropzone is a button that opens the device's file picker through `expo-document-picker`, a new optional peer dependency of that package, and reports `{ uri, name, size, mimeType }` files. On native the rich text package exports the read-only `RichText` alone, from the main entry and from `/rich-text`: it draws the HTML the web editor stores (paragraphs, headings, bold, italic, lists, the checklist, quotes, links, images and line breaks). `RichTextEditor` is not exported under the `react-native` condition until editing exists there (#654): editing stays on the web, where TipTap runs. `createComponentConfig` and its native declarations read `tsconfig.native.json` ahead of `tsconfig.json`, for a package whose native renderers compose other registry components and so need their native types without the web files in the same program. The web renderers and their CSS are unchanged. `@behivetech/blocks.core/native` exports `holdsText`, which the native renderers use to decide whether a slot is wrapped in a `Text` (Table now uses it instead of its own copy).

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
- Updated dependencies [ae2703d]
- Updated dependencies [1af61bc]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [ae2703d]
  - @behivetech/blocks.core@0.1.0
  - @behivetech/atoms.card@1.1.0
  - @behivetech/atoms.qr-code@1.1.0

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Patch Changes

- Updated dependencies [ece1035]
  - @behivetech/atoms.card@1.0.0
  - @behivetech/atoms.qr-code@1.0.0
  - @behivetech/get-class-name@1.0.0

## 0.1.3

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
  - @behivetech/get-class-name@0.1.0
  - @behivetech/atoms.card@0.6.2
  - @behivetech/atoms.qr-code@0.1.1

## 0.1.2

### Patch Changes

- 1b59e66: Spell the brand "BEhive" in the READMEs, examples and the scaffolded site README.
- Updated dependencies [4d3c523]
  - @behivetech/atoms.card@0.6.1

## 0.1.1

### Patch Changes

- Updated dependencies [00e81c9]
  - @behivetech/atoms.card@0.6.0

## 0.1.0

### Minor Changes

- 63f27da: New `molecules.qr-card`: a card with title, description, QR code, printed address and footer. It follows the theme on screen and prints at exactly 4 x 6 in with no shadow or background and `break-inside: avoid`. Props `title`, `description`, `url`, `footer`, `label` (the code's accessible name, defaulting to the address), `size` (the code, in rem) and `headingLevel`.

### Patch Changes

- Updated dependencies [63f27da]
  - @behivetech/atoms.qr-code@0.1.0
