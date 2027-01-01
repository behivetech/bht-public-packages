# QR Code

A QR code drawn as inline SVG for any value: one white plate and one path of black modules, rendered synchronously so it works in server components and prints crisply at any size.

## Usage

```jsx
import { QrCode } from "@behivetech/atoms.qr-code";

<QrCode
  value="https://example.com/q/K7M2QX9P"
  label="example.com/q/K7M2QX9P"
/>;
```

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## Color is fixed

The code is always black modules on a white plate, in Light, Dark and print. There is no color prop: inverted or tinted codes fail on many scanners. The plate includes the quiet zone, so the code stays scannable on a near-black page and still prints with background graphics turned off.

## Accessibility

The SVG has `role="img"` and an `aria-label` taken from the required `label` prop. Pass a translated string; the address the code encodes makes a good name.

## Invalid values

If the value is empty or too long to encode, the component renders a dashed box at the same size, keeps the role and label, and never throws, so one bad row cannot break a server-rendered sheet.
