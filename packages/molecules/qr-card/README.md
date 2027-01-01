# QR Card

A printable card with a title, blurb, QR code, the printed address and a footer: it fills its container on screen and prints at exactly 4 x 6 in.

## Usage

```jsx
import { QrCard } from "@behivetech/molecules.qr-card";

<QrCard
  title="Wi-Fi and the router"
  description="Join the network, then scan to see the full steps."
  url="https://example.com/q/K7M2QX9P"
  footer="Northwind"
/>;
```

The ```jsx block above runs live on the docs site. Imports are stripped and every registry export is in scope, so you can compose with other components too.

## Screen and print

On screen the card follows the theme and fills its container up to 24rem at a 2:3 ratio. Printed, it is exactly 4 x 6 in, forced to light colors with no background and no shadow, keeps a 1px cut line, and is never split across pages. The QR code is black on a white plate in every case.

## Top name and the compact card

`topName` puts a small line above the title (one line, such as the organization's name); cards that do not pass it look as before. `compact` prints the card at 3.5 x 5.25 in, so four fit a portrait Letter sheet, with smaller type and a code that defaults to `13` (about 2.2 in); without it the card prints at 4 x 6 in.

## Accessibility

The title is the card's heading (`h3` by default; set `headingLevel` to fit the page outline). The code's accessible name is the `label` prop when given, else the address it encodes, else a plain-text title, else "QR code". If `url` can be empty or unencodable, pass a translated `label` so the dashed invalid box is named in your language. The card is not interactive: the code is for a phone camera, so there is no link or focus stop.

## On React Native

The same `QrCard` renders in an Expo app through the `react-native` export condition, built on the native `Card` and `QrCode` with the same block and the same props except `headingLevel` (React Native has one heading role, so the title is a `heading`) and the web's print layout; `style` is `className` there. `QrCode` draws with `react-native-svg`, an optional peer (install the version your Expo SDK names). The title and the blurb are drawn inside a `Text`, so pass text or inline nodes; a footer given as text is wrapped in a `Text`.
