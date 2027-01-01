# @behivetech/atoms.skeleton

## 1.0.5

### Patch Changes

- Updated dependencies [5787871]
  - @behivetech/blocks.core@0.4.1

## 1.0.4

### Patch Changes

- 91481e3: The native module of each component now records the token every color property reads, so a brand on React Native recolors it by name: where two tokens share a registry color (`outline-variant` and `surface-variant` in Dark, `surface-container-highest` and `surface-variant` in Light) each keeps its own color. Without a brand nothing renders differently.
- 5db1ccc: Import the generated structure-only web module of the block (`<name>.block.web`) instead of its definition, so a web bundle no longer carries every style value and token of the block, and ship that module in the package. The module leaves out what the web runtime never reads: a variant with nothing to say is `sm: {}`, and only a variant's child copy that carries an `a11y` is listed.
- 77c739f: Skeleton placeholders are drawn in the outline-variant color, so in light mode they stand out from a white page and the pulse dims to a light grey instead of fading to white.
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

## 1.0.3

### Patch Changes

- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0

## 1.0.2

### Patch Changes

- ee18600: Examples: the Drawer example pads its panel, the Skeleton example spaces its rows, and the ImageCard single-card examples keep a card's width, so each reads as the component is meant to look.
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

- 1af61bc: Link, Skeleton and Table also have a React Native renderer under the `react-native` export condition. On native, Link is a `Text` with the link role that opens an `external` or URL-scheme `href` through `Linking` (a relative link calls `onPress`), Skeleton pulses and holds still under reduced motion, and Table lays its rows and cells out as flex rows. On the web, Link now draws a visible focus ring for its `bare` variant too (the inline and standalone rings are unchanged); Table's look moves from `th` and `td` selectors onto the `BHT__Table__header-cell` and `BHT__Table__cell` classes, and each `tr` gains a `BHT__Table__row` class, with the rendered result unchanged.
- 1af61bc: Blocks: `childProps("name", { className })` merges a class into a child's own on the web (the native `childProps` refuses it), and the `reducedMotion` entry of `media` may hold `web` declarations, so a web-only animation can stop under reduced motion. Table, Skeleton and the Gallery's lightbox stage are block components: one definition (`<name>.block.ts`) writes the web CSS, and each has the `styles` override. The public props and the `./styles.css` export do not change on the web, and the existing class names stay (Skeleton keeps `BHT__Skeleton--text`); Table's cells gain `BHT__Table__header-cell` and `BHT__Table__cell`. The CSS now sits in the `bht` cascade layer, below any unlayered CSS. A Table column's `className` still reaches its header and body cells; Skeleton's pulse still stops under `prefers-reduced-motion`. This change is the web side of all three: Table and Skeleton get a React Native renderer in a later change of this release, and the lightbox stage gets its own with Gallery.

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
