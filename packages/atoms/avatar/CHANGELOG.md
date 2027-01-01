# @behivetech/atoms.avatar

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

- 1af61bc: Avatar, Notice, Price, QrCode, Sidebar, Spinner, Stat and Textarea are block components: one definition (`<name>.block.ts`) writes the web CSS, and each has the `styles` override. Class names, the `./styles.css` export and the public props do not change on the web, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. A disabled or invalid control adds the matching `aria-*` attribute. Avatar, Notice, Price, Sidebar, Spinner, Stat and Textarea also have a React Native renderer under the `react-native` export condition; QrCode gets its React Native renderer in a later change (react-native-svg).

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
