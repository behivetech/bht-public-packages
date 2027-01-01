# @behivetech/molecules.image-card

## 1.2.2

### Patch Changes

- Updated dependencies [6e58091]
  - @behivetech/atoms.card@1.1.7

## 1.2.1

### Patch Changes

- Updated dependencies [5787871]
  - @behivetech/blocks.core@0.4.1
  - @behivetech/atoms.card@1.1.6
  - @behivetech/icons.base@1.1.5
  - @behivetech/hooks.use-image-status@1.0.2
  - @behivetech/icons.image@1.1.1

## 1.2.0

### Minor Changes

- 8fbdc30: Every registry component styles its own nodes through named block keys (pseudo-elements, hover, focus and pressed states, sibling position, the children of a row's state) instead of selector keys, with the same look in every state. NavItem gains `color` (`"default"` or `"primary"`) and `dense`, so SiteFooter draws its links with them and its own link block is gone. Table's body rows take a `bodyRow` class beside the `row` class they keep, so `BHT__Table__row` and a `styles.row` override still reach them. Page, Sidebar, SidebarLayout and Modal size to the dynamic viewport (`100dvh`) with no `100vh` fallback. Checkbox, Toggle and Select gain internal invalid variants (`invalidFilled`, `invalidChecked`, `invalidOpen`) and SelectItem gains an `icon` child so no rule reaches into another node. Gallery puts its image class on the element a custom `renderImage` returns (merged with the element's own `className`), and ImageCard's `media` slot gets its image class cloned onto it, so a wrapper element around the image styles its own image. Tooltip's wrapper around a disabled control is now `position: relative`, so an absolutely positioned descendant of the control takes the wrapper as its containing block, and a transparent `::after` cover (above the control) takes the pointer in place of `pointer-events: none` on the control.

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
  - @behivetech/icons.base@1.1.4
  - @behivetech/hooks.use-image-status@1.0.2
  - @behivetech/icons.image@1.1.1

## 1.1.4

### Patch Changes

- Updated dependencies [8fccee4]
- Updated dependencies [0015482]
  - @behivetech/blocks.core@0.3.0
  - @behivetech/atoms.card@1.1.4
  - @behivetech/icons.base@1.1.3

## 1.1.3

### Patch Changes

- Updated dependencies [3876f4d]
  - @behivetech/atoms.card@1.1.3
  - @behivetech/icons.base@1.1.2

## 1.1.2

### Patch Changes

- ee18600: Examples: the Drawer example pads its panel, the Skeleton example spaces its rows, and the ImageCard single-card examples keep a card's width, so each reads as the component is meant to look.
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
  - @behivetech/atoms.card@1.1.2
  - @behivetech/blocks.core@0.2.0
  - @behivetech/icons.base@1.1.2

## 1.1.1

### Patch Changes

- ebbb7ea: Package metadata and the Button docs no longer point at one site's design file or quote its contrast numbers: the `registry.design` links are removed from ten packages, and the Button README and prop docs describe the label-color hook in general terms.
- 9a48cc5: The keyboard focus ring is drawn in the primary color instead of the secondary one, so it matches the theme's main accent (a tab's ring now matches its active indicator).
- 6ebfcd3: Republished through npm trusted publishing; no code change.
- Updated dependencies [9a48cc5]
- Updated dependencies [6ebfcd3]
  - @behivetech/atoms.card@1.1.1
  - @behivetech/blocks.core@0.1.1
  - @behivetech/hooks.use-image-status@1.0.2
  - @behivetech/icons.base@1.1.1
  - @behivetech/icons.image@1.1.1

## 1.1.0

### Minor Changes

- 1af61bc: FormField, the icon base (`createIcon`), ConfirmDialog, FileDropzone, ImageCard, PageHeader, PageState and the RichTextEditor's toolbar and link dialog are block components: one definition (`<name>.block.ts`) writes the CSS, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. FormField, FileDropzone, ImageCard, PageHeader, PageState, ConfirmDialog and the icons take the `styles` override (the toolbar and link dialog are internal to the editor). FormField also has a React Native renderer. The `./styles.css` exports and the public props do not change. The icon base, ConfirmDialog, FileDropzone, ImageCard, PageHeader, PageState and the editor get their React Native renderers in later changes of this release: the icons with react-native-svg, and the molecules once Modal, Link and QrCode render on native.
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
  - @behivetech/hooks.use-image-status@1.0.1
  - @behivetech/icons.base@1.1.0
  - @behivetech/icons.image@1.1.0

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
  - @behivetech/hooks.use-image-status@1.0.0
  - @behivetech/atoms.card@1.0.0
  - @behivetech/get-class-name@1.0.0
  - @behivetech/icons.base@1.0.0
  - @behivetech/icons.image@1.0.0

## 0.2.2

### Patch Changes

- 8fe9fb4: Import icons from their own packages (`@behivetech/icons.<name>`), and the shared stylesheet and types from `@behivetech/icons.base`, instead of `@behivetech/atoms.icon`, which no longer exists.
- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
  - @behivetech/icons.base@0.4.0
  - @behivetech/icons.image@0.1.0
  - @behivetech/get-class-name@0.1.0
  - @behivetech/atoms.card@0.6.2
  - @behivetech/hooks.use-image-status@0.1.1

## 0.2.1

### Patch Changes

- Updated dependencies [4d3c523]
  - @behivetech/atoms.card@0.6.1

## 0.2.0

### Minor Changes

- 48c9e6b: Use the shared `hooks.use-image-status`, extract the media box as an inner `BHT__ImageCardMedia` block, switch the Grid Row example to `repeat(auto-fill, minmax(10.5rem, 1fr))` and document that a wrapper or `<picture>` as `media` needs a `key` on the card.

  Class names changed, which breaks any app CSS that targets them:

  - `BHT__ImageCard__media` is now `BHT__ImageCardMedia`
  - `BHT__ImageCard__fallback` is now `BHT__ImageCardMedia__fallback`
  - `BHT__ImageCard--aspect-*` is now `BHT__ImageCardMedia--aspect-*`

### Patch Changes

- Updated dependencies [48c9e6b]
  - @behivetech/hooks.use-image-status@0.1.0

## 0.1.2

### Patch Changes

- Updated dependencies [00e81c9]
- Updated dependencies [6534e7a]
  - @behivetech/atoms.card@0.6.0
  - @behivetech/atoms.icon@0.3.8

## 0.1.1

### Patch Changes

- Updated dependencies [5593d1c]
- Updated dependencies [0e4857f]
  - @behivetech/atoms.card@0.5.0
  - @behivetech/atoms.icon@0.3.7

## 0.1.0

### Minor Changes

- 057cd6c: New `molecules.image-card`: a media slot over an `atoms.card` body with title, subtitle and meta, an optional single link named by the title (`href` and `linkComponent`), `aspectRatio` of 4/5, 1/1 or 3/2, and an image icon fallback when the image fails to load.
