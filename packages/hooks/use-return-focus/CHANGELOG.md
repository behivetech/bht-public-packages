# @behivetech/hooks.use-return-focus

## 1.0.0

### Major Changes

- 06058bf: First release. `useReturnFocus` returns focus to the control that opened a dialog its caller mounts, when the dialog closes and focus was lost, for a dialog of your own built on Radix `Dialog`: pass what it returns as the content's `onCloseAutoFocus`. Focus the page or the user moved elsewhere stays where it is, and `outsidePressMovesOn` makes a press outside a dialog with no backdrop count as the user moving on, while a press in a menu or select popup opened from the dialog counts as inside it.
