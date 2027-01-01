# Drawer

A `Card` docked to one edge of the viewport as a slide-in panel, built on
[Radix `Dialog`](https://www.radix-ui.com/primitives/docs/components/dialog)
for focus trapping, Escape-to-close, and outside-click-to-close. It has no
opinion on what goes inside the panel — an optional `title` renders a header
with a close button, otherwise just the `children` are shown. Pass `closeLabel`
to translate the close button's name ("Close") and `dialogLabel` to translate
the name of a drawer that has no `title` ("Dialog"). With `padding`, the
header's title starts where the padded content does.

While a drawer with a backdrop is open, Tab and Shift+Tab stay inside it and
wrap from its last focusable element to its first and back, and so does
Safari's Option+Tab, which moves through links.

When the drawer closes (Escape, the close button, a click outside, or the page
unmounting it) and focus was lost, falling to the page body, focus goes back to
the control that opened it. Focus the page moved itself, to a new row or an error
notice, or that the user put in a field or pressed on the page outside a drawer
without a backdrop, stays where it is. The opener is the control a pointer
pressed just before the drawer opened, since Safari and Firefox on macOS and every
iPhone browser do not focus a button on a click or a tap, else the element that
had focus. Pass `onCloseAutoFocus` and call `event.preventDefault()` to send focus
elsewhere.

`placement` controls which edge it docks to; `backdrop` controls whether it
blocks the rest of the page or floats alongside content the user can keep
interacting with, e.g. an always-visible properties panel. For a centered
dialog that always blocks the page, use `@behivetech/atoms.modal` instead.

## Usage

```jsx
import { Drawer } from '@behivetech/atoms.drawer';

// A blocking panel docked to the right edge — closes on backdrop click
<Drawer onClose={() => setOpen(false)} title="Add Block" placement="right">
  <div>Panel content</div>
</Drawer>

// A non-blocking panel docked to the right edge — the rest of the page stays
// interactive, and clicking outside the panel does not close it
<Drawer onClose={() => setSelected(null)} title="Block" placement="right" backdrop={false}>
  <div>Properties form</div>
</Drawer>
```

## On React Native

The same `Drawer` renders in an Expo app through the `react-native` export condition, with the same block and the same `onClose`, `title`, `closeLabel`, `dialogLabel`, `icon`, `padding`, `placement` and `backdrop` props; `style` is `className` there. With a `backdrop` it is a React Native `Modal`: a `dialog` that is modal to assistive technology, closed by a tap on the backdrop, the close button or the Android back button, fading in unless the device asks for reduced motion. Without one it is drawn inside its parent, which should fill the screen, and does not block it (it has no back button handling). The panel is drawn by the package, not by `Card`. Web only: `onCloseAutoFocus` (focus is not returned to an element) and `headingLevel` (React Native has one heading role).

The drawer is named by the `accessibilityLabel` you pass, else its `title`, else `dialogLabel` ("Dialog" by default), and its close button by `closeLabel` ("Close"); pass your translations. With `padding`, the title starts where the padded content does.

React Native has no text inheritance. Text you pass straight in as `children` or the `icon` (a string or a number, alone or in a list or a fragment) is drawn by the drawer, in a `Text` with the on-surface color and the body type; a `Text` of your own gets nothing from it, so give it a color. It is presented with no animation until the device has said whether it wants reduced motion (the first one an app opens).

The panel reaches the edges of the screen it touches, under the status bar too (the iOS look), and keeps its content clear of the notch, the status bar and the home indicator by itself: the insets of `react-native-safe-area-context` (an optional peer of `@behivetech/blocks.core`: `npx expo install react-native-safe-area-context`, with its `SafeAreaProvider` around the app) on those edges are the panel's padding (the top and the sides for `top`, the top, the bottom and its own side for `left` and `right`, the bottom and the sides for `bottom`). The panel's own padding in `styles` still wins, and without the library or its provider the panel has no padding, as before. A drawer without a backdrop is drawn inside its parent, which should fill the screen, and takes the same insets: where that parent is already inside the safe area (under a navigation header), override those edges in `styles`. A toast that is shown while a drawer with a backdrop is open is drawn above it, inside the dialog, and so is a tooltip inside it.
