# @behivetech/atoms.notice

## 1.0.5

### Patch Changes

- Updated dependencies [41e3368]
- Updated dependencies [5787871]
  - @behivetech/atoms.button@1.2.1
  - @behivetech/blocks.core@0.4.1
  - @behivetech/icons.close@1.1.1

## 1.0.4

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
- Updated dependencies [d895db1]
- Updated dependencies [e912be3]
- Updated dependencies [8fbdc30]
  - @behivetech/blocks.core@0.4.0
  - @behivetech/atoms.button@1.2.0
  - @behivetech/icons.close@1.1.1

## 1.0.3

### Patch Changes

- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0
  - @behivetech/atoms.button@1.1.3

## 1.0.2

### Patch Changes

- ee18600: Info is blue, error stays red: `--color-info` is now the blue `#4299e1` (it was the tertiary role, which is pink in the Dark scheme and read as an error), with `--color-info-surface` (the same blue at 15%), `--color-info-inverse` (the info tone for the inverse surface) and the new `--color-info-text` (Light `#005a96`, Dark `#9ecaff`, at least 4.5:1 on every surface and on the 15% tint), and the block tokens `color.info`, `color.infoText` and `color.infoSurface`. The Badge `info` variant and the Notice `info` icon use them, on the web and on React Native; the platform brand sheets no longer override `--color-info` with their tertiary color.
- ee18600: Button, NavItem and Notice on React Native: an icon takes the color of the text around it (an icon-only button's label color, the item's text color, the notice's tone), as it does on the web. It was drawn in the default text color, which was hard to read on a filled button. An icon that sets its own `color` keeps it.
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
  - @behivetech/blocks.core@0.2.0
  - @behivetech/atoms.button@1.1.2

## 1.0.1

### Patch Changes

- 6ebfcd3: Republished through npm trusted publishing; no code change.
- Updated dependencies [ebbb7ea]
- Updated dependencies [9a48cc5]
- Updated dependencies [6ebfcd3]
  - @behivetech/atoms.button@1.1.1
  - @behivetech/blocks.core@0.1.1
  - @behivetech/icons.close@1.1.1

## 1.0.0

### Major Changes

- c0a26b2: New general-purpose components for app screens: `PageState` (loading, error, no-access, not-found, empty), `PageHeader`, `Notice`, `Link`, `Avatar` and `Skeleton`. Every component is pure props with no Clerk, Prisma or Next import: links render through `linkComponent`. The combined stylesheet gains their CSS.

### Minor Changes

- 1af61bc: Visible changes:

  - **New tokens in `@behivetech/tokens`:** `--color-success-text` and `--color-warning-text` (Light `#006d3c` and `#914a00`, Dark `#64c58d` and `#f09f5b`, set per mode by `--status-success-text` and `--status-warning-text`), and the tokens `color.successText`, `color.warningText`, `color.successSurface` and `color.warningSurface` for blocks. `--color-success`, `--color-warning` and their `-surface` and `-inverse` tokens are unchanged. Each text token is at least 4.5:1 on every surface from `surface` through `surface-container-highest` and on the 15% tint over each.
  - **Badge `success` and `warning` text:** the text is now the `-text` token, so it reads on its 15% tint in both schemes: Light success `#48bb78` (2.05:1) becomes `#006d3c` (5.45:1 on the tint over `surface`, 4.53:1 over `surface-container-highest`), Light warning `#ed8936` (2.13:1) becomes `#914a00` (5.52:1 and 4.59:1); Dark moves from `#48bb78` and `#ed8936` to `#64c58d` and `#f09f5b` (at least 4.52:1 on the tint over every surface, where the old Dark values were 3.94:1 and 3.8:1 over `surface-container-highest`). Native Badge takes the same colors (it had the Light vivid hex). Badge text no longer reads `--color-success` or `--color-warning`, only `--color-success-text` and `--color-warning-text`, so an app that overrode `--color-success` or `--color-warning` to recolor Badge text must override the `-text` token instead (the tint still follows `--color-success-surface` and `--color-warning-surface`).
  - **Notice icon:** the `success` and `warning` icon takes the same text tokens in Light (5.27:1 and 5.38:1 on `surface-container-high`, up from about 1.8:1; Dark 6.78:1 and 6.71:1), the `info` icon is the `tertiary` role and the `error` icon the `error` role, each written on the icon itself, so an app that overrode `--notice-tone` or `--color-info` to recolor the icon no longer does (the stripe still follows them).
  - **Interactive Card body:** the tile has a minimum size of 2.75rem (44 dp) by 2.75rem on the web and on native, so it is never a smaller press target than WCAG 2.2 asks; a tile already larger does not change.
  - **Notice dismiss, native:** a focused dismiss control dims to 0.6 opacity like a pressed one, for a hardware keyboard.
  - **Tooltip on a disabled control:** the focusable wrapper `span` now has `role="group"`, so a screen reader announces it as the container of the control it explains. This is a new DOM attribute.

  The blocks of Card and Notice now also declare `role: "button"` on the interactive body and the dismiss control; native already passed that role from the component, so nothing changes there. The compiled CSS of Card, Badge and Notice changes only as described above.

- 1af61bc: Avatar, Notice, Price, QrCode, Sidebar, Spinner, Stat and Textarea are block components: one definition (`<name>.block.ts`) writes the web CSS, and each has the `styles` override. Class names, the `./styles.css` export and the public props do not change on the web, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. A disabled or invalid control adds the matching `aria-*` attribute. Avatar, Notice, Price, Sidebar, Spinner, Stat and Textarea also have a React Native renderer under the `react-native` export condition; QrCode gets its React Native renderer in a later change (react-native-svg).

### Patch Changes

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
  - @behivetech/atoms.button@1.1.0
  - @behivetech/icons.close@1.1.0
