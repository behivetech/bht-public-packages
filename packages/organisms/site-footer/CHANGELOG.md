# @behivetech/organisms.site-footer

## 1.1.7

### Patch Changes

- 41e3368: A click near two close controls reaches the right one: the invisible click area of the Button, Select, Toggle, NavItem and Toast actions is exactly the control's own size with a mouse, so it no longer reaches over a neighbor, and stays 48px on a touch screen (`pointer: coarse`). A dense NavItem is 48px high on touch. The site header's menu, the module menu, the settings and admin local navs and the guidebook's switch rows give each control 48px of room on touch.
- Updated dependencies [41e3368]
- Updated dependencies [5787871]
  - @behivetech/atoms.nav-item@1.3.1
  - @behivetech/blocks.core@0.4.1

## 1.1.6

### Patch Changes

- 91481e3: The native module of each component now records the token every color property reads, so a brand on React Native recolors it by name: where two tokens share a registry color (`outline-variant` and `surface-variant` in Dark, `surface-container-highest` and `surface-variant` in Light) each keeps its own color. Without a brand nothing renders differently.
- 5db1ccc: Import the generated structure-only web module of the block (`<name>.block.web`) instead of its definition, so a web bundle no longer carries every style value and token of the block, and ship that module in the package. The module leaves out what the web runtime never reads: a variant with nothing to say is `sm: {}`, and only a variant's child copy that carries an `a11y` is listed.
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
- Updated dependencies [91481e3]
- Updated dependencies [5db1ccc]
- Updated dependencies [22beeb9]
- Updated dependencies [e912be3]
- Updated dependencies [8fbdc30]
  - @behivetech/blocks.core@0.4.0
  - @behivetech/atoms.nav-item@1.3.0

## 1.1.5

### Patch Changes

- Updated dependencies [8fccee4]
  - @behivetech/blocks.core@0.3.0
  - @behivetech/atoms.nav-item@1.2.1

## 1.1.4

### Patch Changes

- 06058bf: SiteFooter's links sit closer together on the web from 768 px up, where a group's links stack in a column: each link has half NavItem's block padding and the rows no longer keep a 44 px minimum height, so the links read as one list (about 28 px apart instead of 44 px). On a phone the links keep their 44 px rows. In both cases a link's hit area is exactly its own row, instead of NavItem's 48 px hit area, which reached into the next link: from 768 px up it is the link's own box, about 28 px tall (above WCAG 2.2 AA's 24 px minimum), and below it the 44 px row; a click anywhere in a link's row opens that link and no other. Native is unchanged.
- Updated dependencies [06058bf]
- Updated dependencies [06058bf]
  - @behivetech/atoms.nav-item@1.2.0

## 1.1.3

### Patch Changes

- d00d9f5: SiteFooter: the links under each group title are drawn in the link color (`primary`), on the web and on React Native, so they no longer read the same gray as the title. The title keeps its small uppercase label.
  - @behivetech/atoms.nav-item@1.1.2

## 1.1.2

### Patch Changes

- ee18600: SiteFooter: a group's title is a small capital label in the muted text color, so it no longer reads as one of the links under it.
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
- Updated dependencies [ee18600]
  - @behivetech/blocks.core@0.2.0
  - @behivetech/atoms.nav-item@1.1.2

## 1.1.1

### Patch Changes

- ebbb7ea: Package metadata and the Button docs no longer point at one site's design file or quote its contrast numbers: the `registry.design` links are removed from ten packages, and the Button README and prop docs describe the label-color hook in general terms.
- Updated dependencies [9a48cc5]
- Updated dependencies [6ebfcd3]
  - @behivetech/atoms.nav-item@1.1.1
  - @behivetech/blocks.core@0.1.1

## 1.1.0

### Minor Changes

- 1af61bc: The last stylesheets of the registry are blocks: Gallery (its grid, thumbnail and lightbox), HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText, the RichTextEditor frame and ImageCardMedia. One definition (`<name>.block.ts`) writes each one's CSS, with the same class names and rules, and the CSS now sits in the `bht` cascade layer, below any unlayered CSS. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichText and RichTextEditor take the `styles` override. Each gets its React Native renderer in a later change of this release. The `./styles.css` exports and the other props do not change. Gallery, HeroBanner, SiteFooter, SiteHeader, PrintDocument, QrCard, RichTextEditor and ImageCard no longer depend on `@behivetech/get-class-name`, and Gallery, SiteFooter and SiteHeader no longer depend on the token package (`@behivetech/tokens`, published as `@behivetech/cms.base-styles` until this release): the app loads the token sheet.

  `@behivetech/blocks.core`: a root or a child declares the run-time custom properties it accepts with `vars` (a camelCase name mapped to a custom property name), and `useBlock` and `childProps` take values for those names only, typed: an unknown name is a type error. The web sets them in the element's `style`, which is then the only inline style a block component has; native ignores them. `cssUrl(url)` quotes and escapes a URL for such a value, and a value with a `;`, `{` or `}` outside a quoted string is skipped. HeroBanner passes its image URLs this way, through `cssUrl`. `vars` is refused under a variant's children. A `@container` block now refuses a brace or a semicolon in its condition. `defineBlock` validates a definition only while developing (where `process.env.NODE_ENV` is not `production`): a production bundle no longer carries the checks, which the builder repeats at build time.

- 1af61bc: NavItem, HeroBanner, Gallery, SiteHeader, SiteFooter, Page, SidebarLayout and PrintDocument also have a React Native renderer under the `react-native` export condition, composing the native Link, Button, Modal, Drawer, Spinner and icons where the web does. On native, HeroBanner draws its image under a scrim and its call-to-actions are `Link`s (`onCtaPress` handles a relative `href`); Gallery is a wrapping grid of square thumbnails with a lightbox in a fullscreen `Modal` (no swipe or masonry); SiteHeader and SiteFooter take `onLinkPress` in place of `linkComponent`, and the header's links sit in a `Drawer` below 1024 dp; Page is a screen-filling `View` with no `title` or `description`; SidebarLayout is a row of the sidebar and a scrolling main column; PrintDocument is a scrollable view whose contents entries scroll to their sections, with the paper-only parts left out; NavItem is a link `Pressable` with no `href` or `asChild`. On the web, the SidebarLayout content area names its background color before the `background` that replaces it, so the computed style is unchanged. A new `on-scrim` color token (`--md-sys-color-on-scrim`, white in both schemes) is the text color over an image under a scrim; HeroBanner uses it on the web and on native, and on native now draws its surface color and scrim with no image and aligns its text itself.

### Patch Changes

- 159ee29: American spelling in READMEs, prop docs and comments (color, behavior, center). No change in behavior.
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
  - @behivetech/atoms.nav-item@1.1.0

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Patch Changes

- Updated dependencies [ece1035]
  - @behivetech/atoms.nav-item@1.0.0
  - @behivetech/cms.base-styles@1.0.0
  - @behivetech/get-class-name@1.0.0

## 0.2.0

### Minor Changes

- 8fe9fb4: Phone layout change: below the medium breakpoint the links of a group wrap in a row with a small rem gap instead of a tall single column, so a short group sits on one line; each link keeps a 2.75rem tap target. From the medium breakpoint the links stack in a column as before. The lead and the groups wrap rather than holding a fixed width.

### Patch Changes

- 8fe9fb4: Declare `"sideEffects": ["**/*.css"]` so a bundler can drop the package when its exports are unused. Packages that build class names depend on `@behivetech/get-class-name` (a real dependency, kept external) instead of bundling their own copy of the helper, so an app loads it once.
- Updated dependencies [8fe9fb4]
- Updated dependencies [8fe9fb4]
  - @behivetech/get-class-name@0.1.0
  - @behivetech/atoms.nav-item@0.5.2

## 0.1.3

### Patch Changes

- 1b59e66: Spell the brand "BEhive" in the READMEs, examples and the scaffolded site README.
- Updated dependencies [1b59e66]
- Updated dependencies [b12f0c9]
  - @behivetech/cms.base-styles@0.5.1
  - @behivetech/atoms.nav-item@0.5.1

## 0.1.2

### Patch Changes

- cb4aabe: Gallery, SiteFooter and SiteHeader now list `@behivetech/cms.base-styles` in `dependencies` instead of `devDependencies`, because their shipped `.module.scss` source `@use`s its breakpoints. A consumer compiling the source gets the package installed. The published `dist/index.css` is unchanged.

## 0.1.1

### Patch Changes

- c1ffc73: Publish from the release workflow so the package's npm trusted publisher is validated.

## 0.1.0

### Minor Changes

- 10b3e86: Add SiteFooter: a brand, grouped NavItem links, free children and a legal line that stack on small screens and sit in columns from the medium breakpoint. A `linkComponent` prop renders every link through a router link that takes `href`, such as Next's `Link`, wrapped by NavItem's `asChild`.

### Patch Changes

- Updated dependencies [ee25c3c]
  - @behivetech/atoms.nav-item@0.5.0
