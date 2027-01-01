# @bht-component-registry/env

## 0.3.2

### Patch Changes

- b26973b: The component build no longer loads the Sass plugin, and the `*.module.scss` typing and the `esbuild-sass-plugin` and `postcss-modules` dependencies are removed. `dist/index.css` is built from each block's `<name>.block.css` as before, with the same output.
- Updated dependencies [b26973b]
- Updated dependencies [371a290]
  - @behivetech/blocks.builder@0.5.1

## 0.3.1

### Patch Changes

- Updated dependencies [d9b09b7]
- Updated dependencies [93402d5]
- Updated dependencies [cebab1e]
- Updated dependencies [8125b46]
- Updated dependencies [f84f736]
- Updated dependencies [91481e3]
- Updated dependencies [6422622]
- Updated dependencies [16d8e83]
- Updated dependencies [2af8a33]
- Updated dependencies [14dc1aa]
- Updated dependencies [c2f4f83]
- Updated dependencies [c7ce710]
- Updated dependencies [07f1968]
- Updated dependencies [5b6061d]
- Updated dependencies [fb5b297]
- Updated dependencies [0d69bf5]
- Updated dependencies [afbab32]
- Updated dependencies [5db1ccc]
- Updated dependencies [d895db1]
- Updated dependencies [e912be3]
  - @behivetech/blocks.builder@0.5.0

## 0.3.0

### Minor Changes

- 1af61bc: Blocks on React Native: the same `useBlock(block, variants, options)` call returns `style` arrays on native. A native renderer imports it from the new `@behivetech/blocks.core/native` subpath (with its own types, so one `tsc` program checks a package's web and native renderers with the right types each); the root entry stays web-only. A child's `style` is its base entry followed by its entry under each variant that restyles it; the consumer's `style` comes last, and the root's `hitSlop` is returned as a prop. `BlockSchemeProvider` forces a color scheme on native (the web one renders its children), `createNativeBlock` makes the module the block builder writes, and `react-native` and `react` are optional peer dependencies, so a web install never installs them. `createComponentConfig` takes `native: true` for a package with `.native.tsx` renderers: a third pass builds `dist/index.native.js` from the same `index.ts`, with `.native` files ahead of the web ones, no stylesheet, and the package's own tsup options and entry names kept.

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

- 1af61bc: ConfirmDialog, PageHeader, PageState, ImageCard, QrCard, FileDropzone and RichText have a React Native renderer under the `react-native` export condition, built from the same blocks, and compose the native renderers of the components they are made of (ConfirmDialog the native Modal and Button, QrCard and ImageCard the native Card, PageState the native Spinner). Each takes the web's props, with `style` in place of `className` and without `headingLevel` (React Native has one heading role); each README lists the rest. PageState moves the screen reader's focus to the title of an error and announces `loading` on iOS. ImageCard takes an `Image` element as `media`, swaps it for an icon when it calls `onError`, and has `href` and `onPress` in place of `linkComponent`. FileDropzone is a button that opens the device's file picker through `expo-document-picker`, a new optional peer dependency of that package, and reports `{ uri, name, size, mimeType }` files. On native the rich text package exports the read-only `RichText` alone, from the main entry and from `/rich-text`: it draws the HTML the web editor stores (paragraphs, headings, bold, italic, lists, the checklist, quotes, links, images and line breaks). `RichTextEditor` is not exported under the `react-native` condition until editing exists there (#654): editing stays on the web, where TipTap runs. `createComponentConfig` and its native declarations read `tsconfig.native.json` ahead of `tsconfig.json`, for a package whose native renderers compose other registry components and so need their native types without the web files in the same program. The web renderers and their CSS are unchanged. `@behivetech/blocks.core/native` exports `holdsText`, which the native renderers use to decide whether a slot is wrapped in a `Text` (Table now uses it instead of its own copy).
- 1af61bc: `@behivetech/blocks.core` gains `@behivetech/blocks.core/tokens` (the generated token references, moved from `@behivetech/tokens`), `hook` and `css` for styling hooks and composite web values, and exports `toKebab`, `isValidKey` and `UNIVERSAL_STYLE_KEYS` from `@behivetech/blocks.core/build`, which the web builder shares with `defineBlock`. `createComponentConfig` emits a plain `.css` import to `dist/index.css` instead of folding it into the JavaScript, which is what a block's generated stylesheet needs to stay the package's `./styles.css`; no existing package's output changes.

## 0.2.0

### Minor Changes

- 06cf341: `createComponentConfig` takes `client: true` (or a list of entry names) to lead a package's build with `"use client"`, and the build fails when the finished `dist/` disagrees with the option.
