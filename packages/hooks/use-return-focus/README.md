# Use Return Focus

Gives focus back to the control that opened a dialog when the dialog closes and focus was lost, for a dialog the page mounts itself, so a Radix `Dialog.Content` that has no `Dialog.Trigger` does not drop keyboard and screen reader users on the page body.

## Usage

With Radix, pass what the hook returns to `Dialog.Content` as `onCloseAutoFocus`:

```ts
import * as Dialog from "@radix-ui/react-dialog";
import { useReturnFocus } from "@behivetech/hooks.use-return-focus";

const Panel = ({ onClose }: { onClose: () => void }) => {
  // Call it where the content is rendered, so the opener is read as the dialog mounts.
  const returnFocus = useReturnFocus();
  return (
    <Dialog.Root open onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Content onCloseAutoFocus={returnFocus}>
          <Dialog.Title>Panel</Dialog.Title>
          <Dialog.Close>Close panel</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
```

This snippet is not run on the docs page, which has no Radix to render. The live example below runs, and its panel calls the handler itself, on a timer after it unmounts, as Radix does:

```jsx
import { useEffect, useRef, useState } from "react";
import { useReturnFocus } from "@behivetech/hooks.use-return-focus";

const Panel = ({ onClose }) => {
  // Radix calls this handler as the dialog unmounts; here the panel does it.
  const returnFocus = useReturnFocus();
  const latest = useRef(returnFocus);
  useEffect(() => {
    latest.current = returnFocus;
  });
  useEffect(
    () => () => {
      window.setTimeout(
        () => latest.current(new Event("focus", { cancelable: true })),
        0,
      );
    },
    [],
  );
  return (
    <div role="dialog" aria-label="Panel">
      <button type="button" onClick={onClose}>
        Close panel
      </button>
    </div>
  );
};

const Example = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open panel
      </button>
      {open && <Panel onClose={() => setOpen(false)} />}
    </>
  );
};

<Example />;
```

The ```jsx block above runs live on the docs site. The signature, parameters and return value shown there come from the hook's TypeScript and JSDoc; keep the `@param`, `@returns` and `@example` tags current.

## Behavior

- With Radix, pass the returned handler to `Dialog.Content` as `onCloseAutoFocus`. Call `useReturnFocus` in the component that renders the content, so the opener is read when the dialog mounts.
- The opener is the control a pointer pressed in the last second, else the focused element: Safari and Firefox on macOS and every iPhone browser do not focus a button on a click or a tap.
- Focus goes back only when it was lost: on the page body, or on the container of an enclosing dialog that holds the opener. Focus the page or the user put somewhere else stays there, and so does a close after the user pressed another control. An opener that is gone gets nothing.
- Pass your own `onCloseAutoFocus` as the first argument; it runs first, and one that calls `preventDefault()` decides instead.
- A dialog with no backdrop stays open when the user presses the page behind it. Pass `{ outsidePressMovesOn: true }` as the second argument and a press outside the dialog, on anything but the opener, counts as the user moving on. A press inside a menu or select popup opened from the dialog counts as inside it.
- `@behivetech/atoms.modal` and `@behivetech/atoms.drawer` use it, so a Modal, a Drawer and a ConfirmDialog already return focus.
