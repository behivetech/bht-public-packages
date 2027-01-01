# @behivetech/icons.base

## 1.1.5

### Patch Changes

- Updated dependencies [5787871]
  - @behivetech/blocks.core@0.4.1

## 1.1.4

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

- 6ebfcd3: Republished through npm trusted publishing; no code change.
- Updated dependencies [6ebfcd3]
  - @behivetech/blocks.core@0.1.1

## 1.1.0

### Minor Changes

- 1af61bc: FormField, the icon base (`createIcon`), ConfirmDialog, FileDropzone, ImageCard, PageHeader, PageState and the RichTextEditor's toolbar and link dialog are block components: one definition (`<name>.block.ts`) writes the CSS, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. FormField, FileDropzone, ImageCard, PageHeader, PageState, ConfirmDialog and the icons take the `styles` override (the toolbar and link dialog are internal to the editor). FormField also has a React Native renderer. The `./styles.css` exports and the public props do not change. The icon base, ConfirmDialog, FileDropzone, ImageCard, PageHeader, PageState and the editor get their React Native renderers in later changes of this release: the icons with react-native-svg, and the molecules once Modal, Link and QrCode render on native.
- 1af61bc: Icons and QrCode have a React Native renderer under the `react-native` export condition. `createIcon` (`@behivetech/icons.base`) draws the glyph with react-native-svg: `size`, a `color` prop (the on-surface color by default, since native has no text color to inherit) and `titleAccess` as the accessible name, hidden from assistive technology without one. Every icon package declares `"blocks": { "native": true }` explicitly and renders natively through `icons.base`; none has a renderer of its own, so an icon's geometry is still written once. QrCode draws the same module grid as the web one (shared in `qr-layout.ts`) with react-native-svg, and the invalid box when a value cannot be encoded. `react-native-svg` is an optional peer dependency of `icons.base` and `atoms.qr-code`: a web install never installs it, an Expo app installs the SDK's own version. QrCode now imports the encoder's core module (`qrcode/lib/core/qrcode.js`) instead of the package entry, which loads Node-only code a React Native bundle cannot resolve; its web output is unchanged, and its stylesheet lists `height` with the other web-only declarations (the same rule).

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

- Updated dependencies [ece1035]
  - @behivetech/get-class-name@1.0.0

## 0.4.0

### Minor Changes

- 8fe9fb4: Icons are one package each, and the base moves out of `atoms`: `@behivetech/icons.base` (renamed from `@behivetech/atoms.icon`, which is deprecated and gets no further release, so this continues its 0.3.8 as 0.4.0) holds `createIcon` (hidden from assistive technology unless named, `titleAccess` as a `<title>` with `role="img"`, `focusable="false"`, `ref` on the root svg, svg attributes that override the defaults), its types and the stylesheet (`@behivetech/icons.base/styles.css`). The glyph exports and the name-keyed `Icon` of `atoms.icon` are gone. Import a glyph from its package, `import { CheckIcon } from "@behivetech/icons.check"` (also the default export), or the name-keyed `Icon` from `@behivetech/icons.all`.

### Patch Changes

- Updated dependencies [8fe9fb4]
  - @behivetech/get-class-name@0.1.0
