# @behivetech/icons.chevrons-up-down

## 1.0.1

### Patch Changes

- 6ebfcd3: Republished through npm trusted publishing; no code change.
- Updated dependencies [6ebfcd3]
  - @behivetech/icons.base@1.1.1

## 1.0.0

### Major Changes

- 407fc4b: New icons for the hub UI kit, in the Lucide geometry the other icons use: bell, building, calendar, chevrons-up-down, circle-alert, circle-check, circle-help, compass, ellipsis, house, inbox, layout-grid, list-checks, lock, log-out, mail, map, plus, power, search, settings, sticky-note, triangle-alert, user and users. `icons.all` lists them.

### Minor Changes

- 1af61bc: Icons and QrCode have a React Native renderer under the `react-native` export condition. `createIcon` (`@behivetech/icons.base`) draws the glyph with react-native-svg: `size`, a `color` prop (the on-surface color by default, since native has no text color to inherit) and `titleAccess` as the accessible name, hidden from assistive technology without one. Every icon package declares `"blocks": { "native": true }` explicitly and renders natively through `icons.base`; none has a renderer of its own, so an icon's geometry is still written once. QrCode draws the same module grid as the web one (shared in `qr-layout.ts`) with react-native-svg, and the invalid box when a value cannot be encoded. `react-native-svg` is an optional peer dependency of `icons.base` and `atoms.qr-code`: a web install never installs it, an Expo app installs the SDK's own version. QrCode now imports the encoder's core module (`qrcode/lib/core/qrcode.js`) instead of the package entry, which loads Node-only code a React Native bundle cannot resolve; its web output is unchanged, and its stylesheet lists `height` with the other web-only declarations (the same rule).

### Patch Changes

- Updated dependencies [159ee29]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
- Updated dependencies [1af61bc]
- Updated dependencies [ae2703d]
  - @behivetech/icons.base@1.1.0
