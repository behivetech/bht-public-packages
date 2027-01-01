# Toast

A toast viewport to mount once, anywhere in the app; `showToast()` from anywhere then renders a dismissible, auto-expiring Radix toast in it. Pass `dismissLabel` to translate the name of each toast's dismiss control ("Dismiss").

## Usage

```jsx
import { Toast } from "@behivetech/atoms.toast";

<Toast>Content</Toast>;
```

## On React Native

The same `Toast`, `showToast` and `dismissToast` render in an Expo app through the `react-native` export condition, with the same block and the same `duration` and `dismissLabel` props. Mount `Toast` once, anywhere inside the app's `OverlayHost` (`@behivetech/blocks.core/native`, mounted once around the app). `showToast` calls the mounted `Toast` directly (there is no `window` on native). Each toast announces itself (an `alert` for an error or a warning, a `status` otherwise, and an announcement for a screen reader that only speaks those), dismisses itself after `duration`, and closes on its dismiss control. There is no swipe, and toasts appear with no animation, so reduced motion has nothing to reduce.

The toasts are drawn in the overlay layer of the window on top, above everything else: one that is shown while a Modal, a Drawer, a DropdownMenu or a Select is open is on screen, over it, and one that is up when a window opens or closes moves with it and keeps its time. The viewport passes touches through and sits 16 dp inside the safe area, above the home indicator, by itself: it reads the insets of `react-native-safe-area-context` (an optional peer of `@behivetech/blocks.core`: `npx expo install react-native-safe-area-context`, with its `SafeAreaProvider` around the app), and without the library or its provider it sits 16 dp above the bottom of the screen as before. In an app that mounts no `OverlayHost` the toasts are drawn over the view that holds `Toast`, as before, under any open window. Android speaks a toast through its live region and iOS through an announcement, and a screen reader reaches it inside an open window too.
