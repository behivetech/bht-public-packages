# ConfirmDialog

A `Modal` pre-wired with a message and confirm/cancel actions, for "are you sure?" moments such as confirming a delete. When it closes, focus goes back to the control that opened it, as the `Modal` README describes.

## Usage

```jsx
import { ConfirmDialog } from "@behivetech/molecules.confirm-dialog";

<ConfirmDialog>Content</ConfirmDialog>;
```

## On React Native

The same `ConfirmDialog` renders in an Expo app through the `react-native` export condition, built on the native `Modal` and `Button` with the same block and the same props (`open`, `onOpenChange`, `title`, `message`, `confirmLabel`, `cancelLabel`, `onConfirm`, `variant`). The Android back button and a tap on the backdrop call `onOpenChange(false)`; the dialog is an `alertdialog` (it interrupts to ask for an answer) named by its `title`. The `message` is drawn inside a `Text`, so pass text or inline nodes. The actions are the `Modal`'s footer, kept below the content while the content scrolls, and the message sits in the panel's `lg` padding. For safe-area insets see the `Modal` README.
