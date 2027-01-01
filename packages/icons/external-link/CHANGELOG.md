# @behivetech/icons.external-link

## 1.1.1

### Patch Changes

- 6ebfcd3: Republished through npm trusted publishing; no code change.
- Updated dependencies [6ebfcd3]
  - @behivetech/icons.base@1.1.1

## 1.1.0

### Minor Changes

- 1af61bc: Icons and QrCode have a React Native renderer under the `react-native` export condition. `createIcon` (`@behivetech/icons.base`) draws the glyph with react-native-svg: `size`, a `color` prop (the on-surface color by default, since native has no text color to inherit) and `titleAccess` as the accessible name, hidden from assistive technology without one. Every icon package declares `"blocks": { "native": true }` explicitly and renders natively through `icons.base`; none has a renderer of its own, so an icon's geometry is still written once. QrCode draws the same module grid as the web one (shared in `qr-layout.ts`) with react-native-svg, and the invalid box when a value cannot be encoded. `react-native-svg` is an optional peer dependency of `icons.base` and `atoms.qr-code`: a web install never installs it, an Expo app installs the SDK's own version. QrCode now imports the encoder's core module (`qrcode/lib/core/qrcode.js`) instead of the package entry, which loads Node-only code a React Native bundle cannot resolve; its web output is unchanged, and its stylesheet lists `height` with the other web-only declarations (the same rule).

### Patch Changes

- 159ee29: American spelling in READMEs, prop docs and comments (color, behavior, center). No change in behavior.
- Updated dependencies [159ee29]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
  - @behivetech/icons.base@1.1.0

## 1.0.0

### Major Changes

- ece1035: Published to npmjs again, and the components start at 1.0.0. Every `@behivetech` package moves from GitHub Packages back to the public npm registry (`registry.npmjs.org`), where it installs without a token; remove the `@behivetech:registry=https://npm.pkg.github.com` line and its token from your `.npmrc`. Nothing in the packages' APIs changes with this version: the major marks the stable line and the registry move.

### Patch Changes

- Updated dependencies [ece1035]
- Updated dependencies [af02f79]
  - @behivetech/icons.base@1.0.0

## 0.1.0

### Minor Changes

- 8fe9fb4: Icons are one package each, and the base moves out of `atoms`: `@behivetech/icons.base` (renamed from `@behivetech/atoms.icon`, which is deprecated and gets no further release, so this continues its 0.3.8 as 0.4.0) holds `createIcon` (hidden from assistive technology unless named, `titleAccess` as a `<title>` with `role="img"`, `focusable="false"`, `ref` on the root svg, svg attributes that override the defaults), its types and the stylesheet (`@behivetech/icons.base/styles.css`). The glyph exports and the name-keyed `Icon` of `atoms.icon` are gone. Import a glyph from its package, `import { CheckIcon } from "@behivetech/icons.check"` (also the default export), or the name-keyed `Icon` from `@behivetech/icons.all`.

### Patch Changes

- Updated dependencies [8fe9fb4]
  - @behivetech/icons.base@0.4.0
