# @behivetech/molecules.page-header

## 1.0.5

### Patch Changes

- Updated dependencies [5787871]
  - @behivetech/blocks.core@0.4.1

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
- Updated dependencies [e912be3]
  - @behivetech/blocks.core@0.4.0

## 1.0.3

### Patch Changes

- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0

## 1.0.2

### Patch Changes

- Updated dependencies [ee18600]
  - @behivetech/blocks.core@0.2.0

## 1.0.1

### Patch Changes

- 6ebfcd3: Republished through npm trusted publishing; no code change.
- Updated dependencies [6ebfcd3]
  - @behivetech/blocks.core@0.1.1

## 1.0.0

### Major Changes

- c0a26b2: New general-purpose components for app screens: `PageState` (loading, error, no-access, not-found, empty), `PageHeader`, `Notice`, `Link`, `Avatar` and `Skeleton`. Every component is pure props with no Clerk, Prisma or Next import: links render through `linkComponent`. The combined stylesheet gains their CSS.

### Minor Changes

- 1af61bc: FormField, the icon base (`createIcon`), ConfirmDialog, FileDropzone, ImageCard, PageHeader, PageState and the RichTextEditor's toolbar and link dialog are block components: one definition (`<name>.block.ts`) writes the CSS, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. FormField, FileDropzone, ImageCard, PageHeader, PageState, ConfirmDialog and the icons take the `styles` override (the toolbar and link dialog are internal to the editor). FormField also has a React Native renderer. The `./styles.css` exports and the public props do not change. The icon base, ConfirmDialog, FileDropzone, ImageCard, PageHeader, PageState and the editor get their React Native renderers in later changes of this release: the icons with react-native-svg, and the molecules once Modal, Link and QrCode render on native.
- 1af61bc: ConfirmDialog, PageHeader, PageState, ImageCard, QrCard, FileDropzone and RichText have a React Native renderer under the `react-native` export condition, built from the same blocks, and compose the native renderers of the components they are made of (ConfirmDialog the native Modal and Button, QrCard and ImageCard the native Card, PageState the native Spinner). Each takes the web's props, with `style` in place of `className` and without `headingLevel` (React Native has one heading role); each README lists the rest. PageState moves the screen reader's focus to the title of an error and announces `loading` on iOS. ImageCard takes an `Image` element as `media`, swaps it for an icon when it calls `onError`, and has `href` and `onPress` in place of `linkComponent`. FileDropzone is a button that opens the device's file picker through `expo-document-picker`, a new optional peer dependency of that package, and reports `{ uri, name, size, mimeType }` files. On native the rich text package exports the read-only `RichText` alone, from the main entry and from `/rich-text`: it draws the HTML the web editor stores (paragraphs, headings, bold, italic, lists, the checklist, quotes, links, images and line breaks). `RichTextEditor` is not exported under the `react-native` condition until editing exists there (#654): editing stays on the web, where TipTap runs. `createComponentConfig` and its native declarations read `tsconfig.native.json` ahead of `tsconfig.json`, for a package whose native renderers compose other registry components and so need their native types without the web files in the same program. The web renderers and their CSS are unchanged. `@behivetech/blocks.core/native` exports `holdsText`, which the native renderers use to decide whether a slot is wrapped in a `Text` (Table now uses it instead of its own copy).

### Patch Changes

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
