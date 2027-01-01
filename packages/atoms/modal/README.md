# Modal

A `Card` centered in the viewport with a dimmed backdrop that blocks
interaction with the rest of the page, built on [Radix `Dialog`](https://www.radix-ui.com/primitives/docs/components/dialog)
for focus trapping, Escape-to-close, and outside-click-to-close. It has no
opinion on what goes inside the panel — an optional `title` renders a header
with a close button, otherwise just the `children` are shown.

`size="fullscreen"` drops the `Card` and fills the viewport on the lowest surface
tier: a top bar holds the `title` and the close button and `children` fill the
rest. It is for content that needs the whole screen, such as a lightbox. Pass
`onCloseAutoFocus` to choose where focus lands when the modal closes,
`closeLabel` to translate the close button's name ("Close"), and `dialogLabel`
to translate the name of a modal that has no `title` ("Dialog").

When the modal closes (Escape, the close button, a click outside, or the page
unmounting it) and focus was lost, falling to the page body, focus goes back to
the control that opened it. Focus the page moved itself, to a new row or an error
notice, stays where it is. The opener is the control a pointer
pressed just before the modal opened, since Safari and Firefox on macOS and every
iPhone browser do not focus a button on a click or a tap, else the element that
had focus. Pass `onCloseAutoFocus` and call `event.preventDefault()` to send focus
elsewhere.

`@behivetech/hooks.use-return-focus` is the same focus return for a dialog of
your own built on Radix `Dialog`: pass what its `useReturnFocus` returns as the
content's `onCloseAutoFocus`.

With `padding`, the header's title starts where the padded content does: the
header takes the content's left and right padding, with or without a `footer`.

Pass `footer` for the dialog's action buttons: they sit below the content and stay
visible while the content scrolls under the panel's height cap, so a long form
never pushes Save off the screen. It is ignored by `size="fullscreen"`.

For a panel that docks to an edge of the viewport instead — optionally
non-blocking — use `@behivetech/atoms.drawer`.

## Usage

```jsx
import { Modal } from "@behivetech/atoms.modal";

<Modal onClose={() => setOpen(false)} title="Add Block">
  <div>Dialog content</div>
</Modal>;
```

## On React Native

The same `Modal` renders in an Expo app through the `react-native` export condition, drawn in React Native's `Modal` with the same block. It takes `onClose`, `title`, `icon`, `size`, `closeLabel`, `dialogLabel`, `padding`, `footer` and `children`, and adds `role`; `style` is `className` there. It is a `dialog` (or, with `role="alertdialog"`, an alert dialog: one that interrupts to ask for an answer) that is modal to assistive technology and named by its title, a tap on the backdrop and the Android back button call `onClose`, and it fades in unless the device asks for reduced motion. The panel is drawn by the package, not by `Card`. Web only: `onCloseAutoFocus` (focus is not returned to an element) and `headingLevel` (React Native has one heading role).

The dialog is named by the `accessibilityLabel` you pass, else a string `title`, else `dialogLabel` ("Dialog" by default; pass your translation); a `title` that is a node names it on Android only, so on iOS pass an `accessibilityLabel`. With `padding`, the title starts where the padded content does.

React Native has no text inheritance. Text you pass straight in as `children`, the `footer` or the `icon` (a string or a number, alone or in a list or a fragment) is drawn by the dialog, in a `Text` with the on-surface color and the body type; a `Text` of your own gets nothing from it, so give it a color. A modal is presented with no animation until the device has said whether it wants reduced motion (the first one an app opens).

The modal keeps clear of the notch, the status bar and the home indicator by itself: the insets of `react-native-safe-area-context` (an optional peer of `@behivetech/blocks.core`: `npx expo install react-native-safe-area-context`, with its `SafeAreaProvider` around the app) are the padding of the whole-screen layer the panel sits in, so a fullscreen modal's top bar starts below the status bar. An edge's own padding in `style` still wins (`paddingTop: 0`; React Native ranks the `padding` shorthand below an edge's own property, so it does not), and without the library or its provider the modal fills the screen as before. A toast that is shown while the modal is open is drawn above it, inside the dialog, and so is a tooltip inside it.
